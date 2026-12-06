# CCF exam service

Everything the static site cannot do: the question bank, candidate accounts, exam
sessions, the journal of issued certificates, the signing key, the public certificate
registry, short certificate links and Open Badges. It is a plain Node HTTP server that
uses only the standard library, so it runs on the stock `node:22-alpine` image with the
code mounted from a ConfigMap; there is nothing to build.

## Why it is not part of the site

`aenix.io` is Hugo on GitHub Pages. A static page cannot keep secrets: a bank shipped in
JavaScript becomes public, and a password checked in the browser is not checked at all.

The service lives on `exam.cert.workshop.aenix.io`, a subdomain of `aenix.io`, on purpose:
browsers treat it as the same site, so the session is not subject to third-party cookie
restrictions that would break a 90-minute exam for some people.

## How a certificate works

A certificate is a signed link:
`https://aenix.io/certification/verify/#<base64url(payload)>.<base64url(Ed25519 signature)>`.
The verify page checks the signature in the browser against `data/cert_keys.json` and the
revocation list `static/certification/revoked.json`; it needs neither this service nor a
database. The service keeps the journal so that certificates can be found, revoked,
recovered and exported as Open Badges.

## Endpoints

Public:

| Method and path | What it does |
|---|---|
| `GET /` | exam front end |
| `POST /login`, `POST /enroll`, `/exam/*` | candidate login and the exam itself |
| `GET /registry?q=<full name or serial>` | registry lookup, rate-limited per IP |
| `GET /cert?serial=<serial>` | lookup by serial, returns the signed token as well (kept for compatibility) |
| `GET /c/<SERIAL>` | short permalink for CVs: OpenGraph/Twitter preview, then a redirect to the verify page; 404 page for unknown serials, a "revoked" page for revoked ones |
| `GET /c/<SERIAL>/assertion.json` | Open Badges 2.0 hosted assertion; `410 Gone` with `revoked: true` when revoked |
| `GET /c/<SERIAL>/badge.png` | baked Open Badge 2.0 PNG (iTXt `openbadges` = assertion URL) |
| `GET /c/<SERIAL>/ob3.jwt` | Open Badges 3.0 `OpenBadgeCredential` as a VC-JWT (EdDSA) |
| `GET /ob/v2/issuer.json`, `GET /ob/v2/badgeclass.json` | OB 2.0 issuer profile and badge class |
| `GET /ob/v3/issuer.json`, `GET /ob/v3/achievement.json` | OB 3.0 issuer profile and achievement |
| `GET /ob/v3/keys/<kid>.json`, `GET /ob/v3/jwks.json` | public keys as JWK; the JWT `kid` points to the first |
| `GET /healthz` | liveness and readiness |

Admin (header `Authorization: Bearer $ADMIN_TOKEN`; an empty token disables them):

| Method and path | What it does |
|---|---|
| `POST /admin/create` | create a candidate account, returns login and password |
| `POST /admin/invite` | create an account with a 72-hour invite link |
| `GET /admin/registry` | list of issued certificates |
| `GET /admin/export` | the whole store as JSON, for backups outside the cluster |
| `POST /admin/import` | journal recovery from previously issued links, see below |

### Registry search

`q` is either a serial (`CCF-2026-XXXXX`, any case) or the holder's full name. A name
matches only as a whole after normalisation: case, repeated spaces and diacritics are
ignored (`José  MÜLLER` finds `Jose Muller`), nothing else is. A single word is
rejected. There is no listing and no partial search, so the registry answers only someone
who already knows the name or the number. The limit is a token bucket per client IP
(taken from `X-Real-IP`, which ingress-nginx sets): 20 requests, refilled at one per
5 seconds (`RATE_CAPACITY`, `RATE_PER_SEC`). `GET /cert` shares the same limit.

### Revocation

A certificate is revoked if its journal record says so or its serial is in
`https://aenix.io/certification/revoked.json` (`REVOKED_URL`), which the service re-reads
every 10 minutes. The public list remains the source of truth for the verify page.

### Open Badges

Both versions are issued for every certificate in the journal; the badge image is
`https://aenix.io/certification/badge-ccf.png` (sources in `tools/badge/`).

**OB 2.0** uses hosted verification: the assertion, badge class and issuer profile all
live on this host, which is what the spec requires when the issuer profile declares no
other origins. OB 2.0 requires a recipient identity, and backpacks (Badgr / Canvas
Credentials, the 1EdTech validator) accept a badge only when that identity matches one the
user has verified in the backpack; email is the identity all of them support. So the
recipient is the holder's email, salted with the serial and hashed with SHA-256, whenever
the journal has an email. Certificates without one (for example, recovered by import)
fall back to `type: "url"` with the short permalink: still valid OB 2.0 and verifiable by
anyone, but a backpack will import it only if the user adds that URL to their profile.

**OB 3.0** follows section 8.2 of the specification: the JWT payload is the credential
itself plus `iss`, `jti`, `nbf`, `exp` and `sub`; the header has only `alg: EdDSA`,
`kid` and `typ: JWT`. The `kid` is an HTTPS URL that returns the public JWK, as section
8.5 requires. The subject is identified by name (plain, as on the certificate) and, when
known, by hashed email. A revoked certificate gets `410` instead of a credential.

Both are signed or backed by the service's current signing key, whichever key signed the
original certificate.

## Keys

The service signs with `SIGNING_KEY` under `SIGNING_KID` and verifies with every key in
`KEYS_PATH`, a copy of the site's `data/cert_keys.json`. Lost keys stay in that file:
certificates they signed keep verifying, and the import endpoint accepts them.

At startup the service refuses to run if `SIGNING_KEY` does not match the public key
registered for `SIGNING_KID`, and warns if the kid is not registered yet. **Order
matters:** the site with the new public key must be deployed before the service signs
with it, otherwise the first certificates will not verify.

A new key pair (the private key never leaves the machine where it is created; keep an
offline copy in two places):

```bash
node -e '
const c=require("node:crypto").webcrypto;
c.subtle.generateKey({name:"Ed25519"},true,["sign","verify"]).then(async kp=>{
  const priv=await c.subtle.exportKey("pkcs8",kp.privateKey);
  const pub=await c.subtle.exportKey("raw",kp.publicKey);
  const fp=await c.subtle.digest("SHA-256",pub);
  console.log("SIGNING_KEY:", Buffer.from(priv).toString("base64"));
  console.log("pub (data/cert_keys.json):", Buffer.from(pub).toString("base64url"));
  console.log("fp:", Buffer.from(fp).toString("hex").slice(0,32));
});'
```

The fingerprint is published in places controlled by different people (DNS, the
programme README, the badge), so trust does not reduce to write access to the site repo.

## Deployment

Kubernetes, namespace `aenix-exam`, manifest `deploy/service.yaml`: one replica (the store
is a single JSON file), `Recreate` strategy, PVC `exam-data` at `/data`, Service and an
Ingress for `exam.cert.workshop.aenix.io` (ingress-nginx, cert-manager issuer
`letsencrypt`).

From the repository root:

```bash
NS=aenix-exam
kubectl create namespace $NS

# Code and the key registry (re-run with --dry-run=client -o yaml | kubectl apply -f -
# after changes, then restart the deployment).
kubectl -n $NS create configmap exam-src --from-file=exam-service/src/
kubectl -n $NS create configmap exam-keys --from-file=cert_keys.json=data/cert_keys.json

# Secrets: values come from your shell, never from files in the repo.
kubectl -n $NS create secret generic exam-secrets \
  --from-literal=SIGNING_KID=ccf-2026b \
  --from-literal=SIGNING_KEY="$SIGNING_KEY" \
  --from-literal=ADMIN_TOKEN="$(openssl rand -hex 24)"
kubectl -n $NS create secret generic exam-bank --from-file=bank.json=/secure/path/bank.json

kubectl apply -f exam-service/deploy/service.yaml
```

| Variable | Meaning |
|---|---|
| `SIGNING_KEY` | Ed25519 private key, PKCS#8, base64 (Secret) |
| `SIGNING_KID` | key id written into every certificate (Secret) |
| `ADMIN_TOKEN` | bearer token for `/admin/*` (Secret) |
| `KEYS_PATH` | verification keys, same format as `data/cert_keys.json` |
| `BANK_PATH` | question bank JSON |
| `DATA_PATH` | store snapshot, `/data/store.json` |
| `SITE_BASE`, `SERVICE_BASE` | `https://aenix.io`, `https://exam.cert.workshop.aenix.io` |
| `PLATFORM_VERSION` | Cozystack version the exam is pinned to |
| `ISSUER_EMAIL` | contact address in the Open Badges issuer profile (required by OB 2.0) |
| `BADGE_PNG_PATH` | optional local badge PNG; by default it is fetched from the site once |
| `REVOKED_URL` | revocation list, defaults to the site's `revoked.json` |

## Persistence and backup

The store (accounts, sessions, answers, issued certificates) is kept in memory and written
to `/data/store.json` as an atomic snapshot (write to a temporary file, then rename) at
most every 400 ms and on shutdown. For an off-cluster copy:

```bash
curl -fsS -H "Authorization: Bearer $ADMIN_TOKEN" \
  https://exam.cert.workshop.aenix.io/admin/export > exam-store-$(date +%F).json
```

The export contains candidate credentials; store it like a secret.

## Journal recovery

The signed links are the certificates, so a lost journal can be rebuilt from the links
holders still have. `POST /admin/import` takes
`{"items": ["<verify URL or token>", {"url": "...", "email": "..."}, ...]}`, verifies every
signature against all known keys and the key's validity window, and records the valid
ones. It answers `{imported, skipped, rejected}`; a serial already recorded with another
token is skipped, not overwritten.

```bash
curl -fsS -H "Authorization: Bearer $ADMIN_TOKEN" -H 'content-type: application/json' \
  --data @links.json https://exam.cert.workshop.aenix.io/admin/import
```

## Question bank

The bank lives in the private repository `aenix-org/certification`
(`deliverables/exam/ccf-items-*.md`) and never in this one. `tools/convert-bank.mjs`
turns the Markdown into the `bank.json` format; it contains no questions and exits
non-zero if any item fails to parse:

```bash
for f in ccf-items-d1-d3.md ccf-items-d4-d7.md; do
  gh api repos/aenix-org/certification/contents/deliverables/exam/$f -q .content | base64 -d > /secure/path/$f
done
node exam-service/tools/convert-bank.mjs /secure/path/ccf-items-*.md > /secure/path/bank.json
```

A form is 60 questions: domains by `WEIGHTS`, difficulty by `DIFFICULTY`, exactly
`MULTI_SELECT` multiple-answer items (all in `src/bank.js`). Questions the candidate has
not seen come first.

## Design decisions

**No repeats across attempts.** Bank 150, form 60. With free sampling, two attempts show
64% of the bank and a third attempt gives someone who memorised answers an expected 73%,
enough to pass without knowing anything. Taking unseen questions first drops that to
62.5%.

**Pass mark in code, not on the pages.** 75%, 45 of 60, the same as KCNA, the closest
comparable multiple-choice exam. It is not published, so it can still move after the beta.

**Answers are saved when given.** A dropped connection or a closed tab costs the candidate
nothing: `/exam/state` returns the position and all answers given so far. An open session
survives a second login from another device.

**The name comes from the account.** If candidates typed it, one shared account could
issue certificates for a whole department.

## Tests

```bash
cd exam-service && node --test
```
