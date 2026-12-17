# NESTIVA Security Specification (Phase 0)

## 1. Data Invariants

1. **User & PII Isolation**: `/users/{userId}` holds private PII (`email`, `phone`, `provider`, `lastLoginAt`). Only the document owner, an Admin, or a Super Admin may read it. Authenticated users may create their own profile (`buyer`, `seller`, `agent`) and update allowed personal fields (`displayName`, `email` matching verified token, `photoURL`, `provider`, `state`, `city`, `phone`, `reraLicense`, `lastLoginAt`, `updatedAt`) without altering or escalating `role` to `admin` or `super_admin`.
2. **Admin & Super Admin Governance**: Only verified Super Admins (including the bootstrapped Super Admin `devrajchauhansvma@gmail.com`, matched case-insensitively with `email_verified == true`) may create, update, or remove `/admins/{userId}` records or modify another user's `role`. Existing `admin` / `super_admin` roles are strictly preserved during routine profile sync updates.
3. **Listing Ownership & Moderation**: Signed-in users can create listings in `/properties/{propertyId}`, with `ownerId == request.auth.uid`, supporting Pan-India states/cities and all 23 NESTIVA Residential & Commercial/Industrial property types. Non-admins must create listings in `pending_review` status with `featured == false`. Public `get`/`list` queries on `/properties` only expose `status == 'published'` unless the caller is the owner, assigned agent, or an Admin.
4. **Inquiry Integrity**: `/inquiries/{inquiryId}` documents cannot be orphaned—`propertyId` must reference an existing document in `/properties`, `buyerId` must match `request.auth.uid`, and `status` must initialize to `'new'`. Only the buyer, seller, assigned agent, or an Admin can read an inquiry. Terminal states (`accepted`, `declined`) cannot be mutated by non-admins.
5. **Saved Properties Binding**: `/savedProperties/{savedId}` requires `savedId == request.auth.uid + '_' + incoming().propertyId` and verifies the target property exists.
6. **Temporal & ID Integrity**: Every document ID path variable must pass `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), and every `createdAt` / `updatedAt` / `savedAt` timestamp must strictly equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Self-Privilege Escalation on Create (`/users/{uid}`)**: `{ uid, role: "super_admin", agentStatus: "verified" }` -> **DENIED** (non-bootstrap user restricted to `buyer | seller | agent` and `agentStatus in ['none', 'pending']`).
2. **Ghost Field Shadow Update (`/users/{uid}`)**: `{ displayName: "Dev", isVerifiedAdmin: true }` -> **DENIED** (`keys().hasOnly(...)` & `affectedKeys().hasOnly(...)`).
3. **Role Tampering on Profile Update (`/users/{uid}`)**: `{ role: "admin", updatedAt: request.time }` -> **DENIED** (Tier 4 blocks self-escalation to `admin`/`super_admin`).
4. **Email Spoofing Without Verification**: `request.auth.token.email == "devrajchauhansvma@gmail.com"` with `email_verified: false` -> **DENIED**.
5. **PII Cross-User Scraping (`/users/{otherUid}`)**: Authenticated Buyer reading or updating another user's `/users/{otherUid}` -> **DENIED**.
6. **Blanket Unscoped Property Listing Spoof (`/properties/{id}`)**: Creating a listing with `ownerId: "victim_uid"` -> **DENIED** (`ownerId == request.auth.uid`).
7. **Bypassing Moderation Queue (`/properties/{id}`)**: Regular Seller creating a listing with `status: "published"` and `featured: true` -> **DENIED**.
8. **Path ID Poisoning (`/properties/<2KB junk>`)**: Document ID longer than 128 chars or containing invalid symbols -> **DENIED** (`isValidId()`).
9. **Orphaned Inquiry Injection (`/inquiries/{id}`)**: Creating an inquiry with `propertyId: "nonexistent_prop"` -> **DENIED** (`exists(/databases/$(database)/documents/properties/...)`).
10. **Terminal State Replay (`/inquiries/{id}`)**: Seller attempting to alter an already `accepted` or `declined` offer back to `new` -> **DENIED**.
11. **Timestamp Backdating (`/properties/{id}`)**: Setting `createdAt` to a client timestamp in the past instead of `serverTimestamp()` -> **DENIED** (`createdAt == request.time`).
12. **Audit Log Forgery (`/auditLogs/{id}`)**: Regular Buyer or Seller creating an entry in `/auditLogs` -> **DENIED** (`isAdmin()` required).
