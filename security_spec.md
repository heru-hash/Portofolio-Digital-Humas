# Security Specification — HumasLoka

## 1. Data Invariants
1. **Public Transparency vs. Permission-Gated Write Authority**: `mou_partners`, `activity_gallery`, and `publication_proofs` are publicly readable (`get`, `list`) without login, while `create`, `update`, and `delete` require an active staff account whose role grants the matching permission (`mou`, `galeri`, `publikasi`) or full `admin` privileges.
2. **PII Isolation (`partnership_inquiries`)**: Public visitors can submit new partnership inquiries (`create`) ONLY with `status == 'Baru'` and server-enforced `createdAt == request.time`. Because inquiries contain `email` and `phone` PII, `get`, `list`, `update`, and `delete` are strictly restricted to active staff with `'inbox'` permission.
3. **Custom Role Governance (`/roles/{roleId}`)**: System roles `'admin'` and `'humas'` cannot be overwritten or deleted. Custom roles require `isRoleAdmin()`, validate permission allowlists (`['mou', 'galeri', 'publikasi', 'inbox', 'roles', 'integrasi']`), and prevent non-full-admins from granting `'roles'` or `'integrasi'` privileges (anti-escalation).
4. **Immutable Audit Trail (`security_logs`)**: Staff logins and admin role/user actions are recorded append-only (`create` only by active staff with `actorUid == request.auth.uid` and `createdAt == request.time`; `update` and `delete` forbidden; `read` restricted to `isRoleAdmin()`).
5. **Verified Primary Identity & Credential Isolation**: `isPrimaryAdmin()` mandates `request.auth != null && request.auth.token.email_verified == true` and verified primary admin email `heru@smanike-gresik.sch.id`. Staff initial credentials (`admin_credentials`) are strictly isolated to `isFullAdmin()` only (never readable by partial custom roles, HUMAS staff, or public callers).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated MoU Create**: Anonymous/public client tries to insert into `mou_partners` -> `PERMISSION_DENIED`.
2. **Unauthorized Module Write**: Staff with role `'operator_galeri'` (`permissions: ['galeri']`) attempts to create or delete `mou_partners/{id}` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: User with `email: 'heru@smanike-gresik.sch.id'` and `email_verified: false` tries to create `mou_partners/{id}` or `/roles/hacked` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on MoU / Custom Role**: Admin payload includes extra ghost field `isSuperUser: true` -> `PERMISSION_DENIED`.
5. **Public PII Scraping on Inquiries**: Unauthenticated or non-authorized user tries `get` or `list` on `partnership_inquiries` -> `PERMISSION_DENIED`.
6. **Privilege Escalation via Custom Role**: Non-full-admin with `'roles'` permission tries to create a role containing `'integrasi'` or assign `'admin'` role to themselves -> `PERMISSION_DENIED`.
7. **Timestamp Forgery**: Client submits `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
8. **Immutable Audit Log Tampering**: Even `isPrimaryAdmin()` attempts `update` or `delete` on `/security_logs/{logId}` -> `PERMISSION_DENIED`.
9. **Resource Poisoning via Oversized ID**: Client attempts write to `/mou_partners/<200-char-invalid-id>` or `/roles/INVALID!ROLE` -> `PERMISSION_DENIED`.
10. **Array Bomb on Activity Gallery or Role Permissions**: Admin submits `activity_gallery` with 25 images (`> 10` limit) or `roles` with 20 permissions -> `PERMISSION_DENIED`.
11. **Non-existent Role Assignment**: Admin attempts to assign `role: 'non_existent_role'` in `/admins/{uid}` -> `PERMISSION_DENIED`.
12. **Self-Assigned Admin Escalation**: Non-admin authenticated user attempts to write their own UID into `/admins/{uid}` without a matching verified `role_invites` document -> `PERMISSION_DENIED`.
