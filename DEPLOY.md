# Toronto Top Media: deployment and DNS (prepared, not applied)

None of these steps has been run. GitHub Pages is not enabled and DNS has not been changed. Deploy and change DNS only after the owner authorizes publication.

## 1. Build for launch

```
npm ci
npm run build:docs   # rebuilds docs/, the deployable copy
npm run check:docs   # must report 0 faults
```

`docs/` already holds the tested release of 22 December 2026. It contains `CNAME` (torontotopmedia.ca), `.nojekyll`, `404.html`, `_headers` (for hosts that read it), `sitemap.xml`, `robots.txt` and `llms.txt`.

Without `TTM_FORM_ENDPOINT`, every enquiry form works in direct-email mode. The visitor reviews their answers, then their own email app opens a ready-to-send message to sales@torontotopmedia.ca. No form service is contacted and nothing is shown as sent. To connect a form service, rebuild with its endpoint:

```
TTM_FORM_ENDPOINT=https://<form service endpoint> npm run build:docs
```

## 2. Hosting: deploy docs/ only, from this private repository

This repository stays private. Only `docs/`, the production website, is deployed. The source, the photo register, the documentation and the development tools never are. The host must be able to serve a private repository. GitHub Free offers Pages only for public repositories.

**Recommended: GitHub Pages with GitHub Pro on formandfieldmedia.** Pages can then serve this private repository, and only the selected folder is published. The Porkbun nameservers and the records in section 3 stay as they are.

1. In the account settings (Settings, Pages, Verified domains), verify `torontotopmedia.ca`. GitHub shows a TXT record to add at Porkbun (host `_github-pages-challenge-formandfieldmedia`). Verify first so that no one else can claim the domain.
2. In the repository settings, under Pages, choose "Deploy from a branch", then select `main` and `/docs`. Confirm that the custom domain is `torontotopmedia.ca`.
3. When DNS has resolved, tick "Enforce HTTPS". GitHub can take up to 24 hours to offer it.

**Another host that connects to private GitHub repositories** also works. Set the publish directory to `docs` and leave the build command empty, since `docs/` is already built. That host's DNS records replace the ones in section 3. Do not change the nameservers without the owner's authorization.

## 3. Porkbun DNS records

Keep Porkbun's nameservers. Do not change them. Change only the records below, in the DNS section for torontotopmedia.ca at Porkbun.

First remove Porkbun's default parking records for the root (`torontotopmedia.ca`) and the wildcard (`*`). Do not touch any mail records (MX, SPF, DKIM).

| Type | Host | Answer | TTL |
| --- | --- | --- | --- |
| A | (blank, the root) | 185.199.108.153 | 600 |
| A | (blank, the root) | 185.199.109.153 | 600 |
| A | (blank, the root) | 185.199.110.153 | 600 |
| A | (blank, the root) | 185.199.111.153 | 600 |
| AAAA | (blank, the root) | 2606:50c0:8000::153 | 600 |
| AAAA | (blank, the root) | 2606:50c0:8001::153 | 600 |
| AAAA | (blank, the root) | 2606:50c0:8002::153 | 600 |
| AAAA | (blank, the root) | 2606:50c0:8003::153 | 600 |
| CNAME | www | formandfieldmedia.github.io | 600 |
| TXT | _github-pages-challenge-formandfieldmedia | (value shown by GitHub in step 2.1) | 600 |

Do not add a wildcard record. These addresses come from GitHub's documentation for custom domains on GitHub Pages. Check them there again on launch day.

### Sales mailbox (must be done before launch)

Every enquiry form on the site addresses its email to sales@torontotopmedia.ca. This mailbox has not been verified. The DNS lookup for torontotopmedia.ca could not be completed on 22 December 2026. Check for an MX record before launch.

If there is none, choose one of these, then wait for the record to resolve:

- **Porkbun email forwarding** sends mail for sales@ to an inbox you already use. Creating the forward in Porkbun (Email, Email Forwarding) adds these records:

| Type | Host | Answer | Priority | TTL |
| --- | --- | --- | --- | --- |
| MX | (blank, the root) | fwd1.porkbun.com | 10 | 600 |
| MX | (blank, the root) | fwd2.porkbun.com | 20 | 600 |
| TXT | (blank, the root) | v=spf1 include:_spf.porkbun.com ~all | | 600 |

- **A hosted mailbox** (Porkbun email hosting, Google Workspace or Microsoft 365): use the MX, SPF and DKIM records that the provider gives, and no other MX records.

Delivery counts as verified only when test enquiries arrive in the sales inbox. Send them from a different address, through both the English and the French contact pages.

## 4. After DNS resolves

1. Open https://torontotopmedia.ca and https://www.torontotopmedia.ca. Both should load the site over HTTPS, and `www` should redirect to the root.
2. Send a test enquiry from both the English and the French contact pages, from an address other than the sales mailbox, and confirm that both arrive at sales@torontotopmedia.ca. The mailbox or forwarding described under "Sales mailbox" must exist first.
3. Submit `https://torontotopmedia.ca/sitemap.xml` to Google Search Console and Bing Webmaster Tools, using your own accounts.
