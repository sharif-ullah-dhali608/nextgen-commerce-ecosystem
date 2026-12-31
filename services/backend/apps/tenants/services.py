"""DNS verification and cache helpers for TenantDomain."""

import dns.exception
import dns.resolver
from django.core.cache import cache


def invalidate_domain_cache(domain: str) -> None:
    cache.delete(f"tenant:domain:{domain.lower().strip()}")


def verify_domain_txt_record(domain: str, expected_token: str) -> tuple[bool, str]:
    """Check _ece-verify.<domain> (and fallback <domain>) TXT records for expected_token."""
    candidates = [f"_ece-verify.{domain}", domain]
    last_error = "No matching TXT verification record found."

    for host in candidates:
        try:
            answers = dns.resolver.resolve(host, "TXT", lifetime=4.0)
        except dns.exception.DNSException as exc:
            last_error = f"DNS lookup failed for {host}: {exc.__class__.__name__}"
            continue

        for rdata in answers:
            txt_value = "".join(
                part.decode("utf-8", errors="ignore") if isinstance(part, bytes) else str(part)
                for part in getattr(rdata, "strings", [])
            ).strip()
            if not txt_value:
                txt_value = str(rdata).strip().strip('"')
            if expected_token in txt_value:
                return True, f"Verified via TXT record on {host}."

    return False, last_error
