"""Add missing official ChatGPT connector CIDRs; never replace lists or rules."""

import argparse
import hashlib
import ipaddress
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request


PROVIDER_URL = "https://openai.com/chatgpt-connectors.json"
API_ORIGIN = "https://api.cloudflare.com/client/v4"
LIST_NAME = "mcp_allowed_ips"
ZONE_ID = "3787f63d39977227bc1cb346e0d67dc9"


def official_ranges(document):
    prefixes = document.get("prefixes")
    if not isinstance(prefixes, list) or not 1 <= len(prefixes) <= 10000:
        raise ValueError("Missing or invalid official connector prefix list")
    networks = []
    for prefix in prefixes:
        keys = [key for key in ("ipv4Prefix", "ipv6Prefix") if key in prefix]
        if len(keys) != 1:
            raise ValueError("Invalid connector prefix record")
        network = ipaddress.ip_network(prefix[keys[0]])
        if (network.version != (4 if keys[0] == "ipv4Prefix" else 6)
                or network.prefixlen < (8 if network.version == 4 else 16)
                or not network.is_global or network.is_multicast or network.is_reserved
                or not network.network_address.is_global or not network.broadcast_address.is_global):
            raise ValueError("Provider prefix is not a bounded public unicast network")
        networks.append(network)
    return list(dict.fromkeys(networks))


def missing_ranges(official, existing):
    # Subtract covered addresses, including partial coverage, rather than
    # overwriting existing entries or submitting overlapping duplicate ranges.
    existing_by_family = {
        version: list(ipaddress.collapse_addresses(n for n in existing if n.version == version))
        for version in (4, 6)
    }
    missing = []
    for network in official:
        remainder = [network]
        for current in existing_by_family[network.version]:
            next_remainder = []
            for piece in remainder:
                if not piece.overlaps(current):
                    next_remainder.append(piece)
                elif not piece.subnet_of(current):
                    next_remainder.extend(piece.address_exclude(current))
            remainder = next_remainder
            if not remainder:
                break
        missing.extend(remainder)
    return [network for version in (4, 6) for network in
            ipaddress.collapse_addresses(n for n in missing if n.version == version)]


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise RuntimeError("Unexpected Cloudflare API redirect")


class Cloudflare:
    def __init__(self, token, account_id):
        token = token.strip()
        account_id = account_id.strip()
        if not token or any(not 33 <= ord(character) <= 126 for character in token):
            raise ValueError("Invalid Cloudflare API credential")
        if len(account_id) != 32 or not all(c in "0123456789abcdef" for c in account_id):
            raise ValueError("Invalid Cloudflare account ID")
        self.token = token
        self.account = f"/accounts/{account_id}/rules/lists"
        self.opener = urllib.request.build_opener(NoRedirect())

    def request(self, path, items=None):
        # Only this fixed Cloudflare origin receives the production credential.
        request = urllib.request.Request(API_ORIGIN + path,
            data=None if items is None else json.dumps(items).encode(),
            headers={"Authorization": "Bearer " + self.token, "Content-Type": "application/json"},
            method="GET" if items is None else "POST")
        try:
            with self.opener.open(request, timeout=20) as response:
                data = json.load(response)
        except urllib.error.HTTPError as error:
            raise RuntimeError(f"Cloudflare API rejected {request.method} {urllib.parse.urlsplit(path).path}: HTTP {error.code}") from None
        if data.get("success") is not True:
            raise RuntimeError("Cloudflare API returned an unsuccessful response")
        return data

    def list_id(self):
        matches = [item for item in self.request(self.account)["result"] if item["name"] == LIST_NAME]
        if len(matches) != 1 or matches[0].get("kind") != "ip":
            raise RuntimeError("Expected exactly one existing managed IP list")
        return matches[0]["id"]

    def entries(self, list_id):
        entries = {}
        cursor = None
        seen = set()
        for _ in range(300):
            params = {"per_page": 100}
            if cursor:
                params["cursor"] = cursor
            data = self.request(f"{self.account}/{list_id}/items?" + urllib.parse.urlencode(params))
            for item in data["result"]:
                entries[ipaddress.ip_network(item["ip"], strict=False)] = item.get("comment")
            cursor = (data.get("result_info") or {}).get("cursors", {}).get("after")
            if not cursor:
                return entries
            if cursor in seen:
                raise RuntimeError("Repeated Cloudflare list pagination cursor")
            seen.add(cursor)
        raise RuntimeError("Cloudflare list exceeded pagination limit")

    def policy_fingerprint(self):
        rules = self.request(f"/zones/{ZONE_ID}/rulesets/phases/http_request_firewall_custom/entrypoint")["result"]["rules"]
        for ref, action in (("consuelo-os-mcp-provider-allow", "skip"),
                            ("consuelo-os-mcp-untrusted-block", "block")):
            candidates = [rule for rule in rules if rule.get("ref") == ref and rule.get("action") == action
                          and rule.get("enabled", True) and "$" + LIST_NAME in rule.get("expression", "")]
            if len(candidates) != 1:
                raise RuntimeError("Expected active managed allow/block policy; refusing to change list")
        return hashlib.sha256(json.dumps(rules, sort_keys=True).encode()).hexdigest()

    def append(self, list_id, networks):
        for offset in range(0, len(networks), 500):
            items = [{"ip": str(network), "comment": "Consuelo OS MCP trusted provider: openai_chatgpt_connectors"}
                     for network in networks[offset:offset + 500]]
            operation = self.request(f"{self.account}/{list_id}/items", items)["result"].get("operation_id")
            if not operation:
                raise RuntimeError("Cloudflare did not return an IP list operation ID")
            for _ in range(60):
                status = self.request(f"{self.account}/bulk_operations/{operation}")["result"].get("status")
                if status == "completed":
                    break
                if status == "failed":
                    raise RuntimeError("Cloudflare IP list append failed")
                if status not in ("pending", "running"):
                    raise RuntimeError("Unexpected Cloudflare IP list operation status")
                time.sleep(2)
            else:
                raise RuntimeError("Cloudflare IP list operation did not complete in time")


def reconcile(cloudflare, official, apply):
    list_id = cloudflare.list_id()
    before_rules = cloudflare.policy_fingerprint()
    before = cloudflare.entries(list_id)
    missing = missing_ranges(official, before)
    print(json.dumps({"official_prefixes": len(official), "existing_entries": len(before),
                      "missing_networks": len(missing), "apply": apply}), flush=True)
    if not apply:
        return
    if missing:
        cloudflare.append(list_id, missing)
    after = cloudflare.entries(list_id)
    if any(network not in after or after[network] != comment for network, comment in before.items()):
        raise RuntimeError("Existing allowlist entries changed during reconciliation")
    if missing_ranges(official, after):
        raise RuntimeError("Official connector allowlist coverage is incomplete after append")
    if cloudflare.policy_fingerprint() != before_rules:
        raise RuntimeError("Firewall rule snapshot changed during reconciliation")
    print(json.dumps({"status": "verified", "added_networks": len(missing), "entries": len(after),
                      "existing_entries_preserved": True, "firewall_rules_unchanged": True}), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true")
    options = parser.parse_args()
    with urllib.request.urlopen(PROVIDER_URL, timeout=20) as response:
        official = official_ranges(json.load(response))
    client = Cloudflare(os.environ.get("CLOUDFLARE_API_TOKEN", ""), os.environ.get("CLOUDFLARE_ACCOUNT_ID", ""))
    reconcile(client, official, options.apply)


if __name__ == "__main__":
    main()
