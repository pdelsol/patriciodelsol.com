#!/usr/bin/env python3
"""One-time conversion of the old WordPress site (www.patriciodelsol.com)
into the plain static files in site/.

Input: a `wget --mirror --page-requisites` copy of the live WordPress site.
Output: a folder that any static host can serve as-is.

What it changes (only plumbing, never the design):
  * files saved by wget as "style.css?ver=4.8.3" lose the "?..." suffix
    (browsers still send the query string; static hosts ignore it);
  * absolute links to https://www.patriciodelsol.com/ become root-relative;
  * WordPress-only <head> links (xmlrpc, RSS feeds, oEmbed, wp-json,
    wlwmanifest, shortlink, generator) are removed;
  * Cloudflare-obfuscated e-mail links are written back as plain mailto:.

Usage: python3 -I scripts/wp_to_static.py MIRROR_DIR OUTPUT_DIR
"""
import os
import re
import shutil
import sys

DOMAIN_RE = re.compile(r"(?:https?:)?(?://|\\/\\/)(?:www\.)?patriciodelsol\.com(?=[/\\\"'\s<)]|$)")

HEAD_JUNK = [
    r'<link rel="pingback"[^>]*>\s*',
    r'<link rel="alternate" type="application/rss\+xml"[^>]*>\s*',
    r"<link rel='https://api\.w\.org/'[^>]*>\s*",
    r'<link rel="EditURI"[^>]*>\s*',
    r'<link rel="wlwmanifest"[^>]*>\s*',
    r"<link rel='shortlink'[^>]*>\s*",
    r'<link rel="alternate" type="(?:application/json|text/xml)\+oembed"[^>]*>\s*',
    r'<meta name="generator" content="WordPress[^>]*>\s*',
]


def cf_decode(hexstr):
    key = int(hexstr[:2], 16)
    return "".join(chr(int(hexstr[i:i + 2], 16) ^ key) for i in range(2, len(hexstr), 2))


def fix_html(s):
    for pat in HEAD_JUNK:
        s = re.sub(pat, "", s)
    # Cloudflare e-mail obfuscation -> plain addresses
    s = re.sub(r'/cdn-cgi/l/email-protection#([0-9a-f]+)',
               lambda m: "mailto:" + cf_decode(m.group(1)), s)
    s = re.sub(r'<(?:span|a)[^>]*class="__cf_email__"[^>]*data-cfemail="([0-9a-f]+)"[^>]*>[^<]*</(?:span|a)>',
               lambda m: cf_decode(m.group(1)), s)
    s = re.sub(r'<script[^>]*cloudflare-static/email-decode\.min\.js[^>]*></script>', "", s)
    return fix_links(s)


def fix_links(s):
    # https://www.patriciodelsol.com/x -> /x   (also the JSON-escaped form)
    s = DOMAIN_RE.sub("", s)
    # a bare domain link that became empty: href="" -> href="/"
    s = re.sub(r'(href|src)=(["\'])\2', r"\1=\2/\2", s)
    return s


def main(src, dst):
    if os.path.exists(dst):
        shutil.rmtree(dst)
    for root, _dirs, files in os.walk(src):
        for name in files:
            path = os.path.join(root, name)
            rel = os.path.relpath(path, src)
            clean = rel.split("?", 1)[0]
            out = os.path.join(dst, clean)
            os.makedirs(os.path.dirname(out), exist_ok=True)
            if os.path.exists(out) and "?" in rel:
                continue  # same file saved twice with different ?ver=
            if clean.endswith((".html", ".css", ".js")) and not clean.endswith(".min.js"):
                with open(path, encoding="utf-8", errors="surrogateescape") as f:
                    s = f.read()
                s = fix_html(s) if clean.endswith(".html") else fix_links(s)
                with open(out, "w", encoding="utf-8", errors="surrogateescape") as f:
                    f.write(s)
            else:
                shutil.copyfile(path, out)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
