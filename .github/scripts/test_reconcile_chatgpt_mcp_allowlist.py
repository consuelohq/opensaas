import ipaddress
import unittest

from reconcile_chatgpt_mcp_allowlist import Cloudflare, missing_ranges, official_ranges, reconcile


class AllowlistTest(unittest.TestCase):
    def test_normalizes_credential_without_disclosing_invalid_value(self):
        client = Cloudflare(" fixture-token\r\n", "a" * 32)
        self.assertEqual(client.token, "fixture-token")
        for token in ("fixture\nsecret", "fixture\x00secret", "  "):
            with self.subTest(token_length=len(token)), self.assertRaisesRegex(ValueError, "Invalid Cloudflare API credential"):
                Cloudflare(token, "a" * 32)

    def test_only_missing_official_networks_are_added(self):
        official = official_ranges({"prefixes": [
            {"ipv4Prefix": "134.138.52.16/28"},
            {"ipv4Prefix": "134.138.52.32/28"},
            {"ipv6Prefix": "2603:1030::/48"},
        ]})
        existing = [ipaddress.ip_network("134.138.52.32/27"),
                    ipaddress.ip_network("2603:1030::/48"),
                    ipaddress.ip_network("160.79.104.0/21")]
        self.assertEqual([str(x) for x in missing_ranges(official, existing)], ["134.138.52.16/28"])
        self.assertEqual(missing_ranges(official, existing + official), [])

    def test_rejects_empty_and_nonpublic_feed(self):
        for value in ({"prefixes": []}, {"prefixes": [{"ipv4Prefix": "0.0.0.0/0"}]},
                      {"prefixes": [{"ipv4Prefix": "192.168.0.0/16"}]},
                      {"prefixes": [{"ipv4Prefix": "invalid"}]}):
            with self.subTest(value=value), self.assertRaises(ValueError):
                official_ranges(value)

    def test_partial_coverage_does_not_duplicate_existing_network(self):
        official = official_ranges({"prefixes": [{"ipv4Prefix": "134.138.52.16/28"}]})
        existing = [ipaddress.ip_network("134.138.52.16/29")]
        self.assertEqual([str(x) for x in missing_ranges(official, existing)], ["134.138.52.24/29"])

    def test_reconcile_preserves_entries_and_only_appends_missing_ranges(self):
        original = {ipaddress.ip_network("160.79.104.0/21"): "existing provider"}
        official = [ipaddress.ip_network("134.138.52.16/28")]

        class Fixture:
            def __init__(self):
                self.items = dict(original)
                self.appends = []

            def list_id(self):
                return "existing-list"

            def policy_fingerprint(self):
                return "preserved deny rules"

            def entries(self, list_id):
                self.assert_list_id(list_id)
                return dict(self.items)

            def assert_list_id(self, list_id):
                if list_id != "existing-list":
                    raise AssertionError("Unexpected target list")

            def append(self, list_id, networks):
                self.assert_list_id(list_id)
                self.appends.append(list(networks))
                self.items.update({network: "new official range" for network in networks})

        fixture = Fixture()
        reconcile(fixture, official, False)
        self.assertEqual(fixture.appends, [])
        reconcile(fixture, official, True)
        self.assertEqual(fixture.appends, [official])
        self.assertEqual(fixture.items | original, fixture.items)
        reconcile(fixture, official, True)
        self.assertEqual(fixture.appends, [official])

        class MissingReadback(Fixture):
            def append(self, list_id, networks):
                self.assert_list_id(list_id)

        with self.assertRaisesRegex(RuntimeError, "coverage is incomplete"):
            reconcile(MissingReadback(), official, True)


if __name__ == "__main__":
    unittest.main()
