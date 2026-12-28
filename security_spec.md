# febyandev Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: All unspecified paths under `/databases/{database}/documents` are denied.
2. **PII Isolation**: `/users/{userId}` contains `email` and is readable only by the owner (`request.auth.uid == userId`) or a verified admin.
3. **No Self-Assigned Privilege Escalation**: Regular users registering under `/users/{userId}` can only create `role: "user"` and can never modify `role` on update. Admin status is strictly derived from `/admins/{uid}` or the bootstrapped verified admin email `febyanputrah14@gmail.com` (`request.auth.token.email_verified == true`).
4. **Catalog Integrity**: `/templates/{templateId}` is publicly readable (contains zero PII) and writable only by verified admins with strict schema bounds.
5. **Order & QRIS Integrity**: `/orders/{orderId}` can only be created by the verified buyer (`buyerUid == request.auth.uid`) in initial state `status == "pending"` with server timestamps (`request.time`). Buyers can only transition their own `pending` order to `paid` modifying exclusively `['status', 'paidAt', 'updatedAt']`; once `paid` or `cancelled`, only admins can modify status (Terminal State Locking).
6. **Query Enforcement**: `allow list` on `/orders/{orderId}` requires `isAdmin() || (isSignedIn() && resource.data.buyerUid == request.auth.uid)`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Admin Escalation**: `CREATE /users/u1` with `{ role: "admin", ... }` as non-admin user.
2. **Role Tampering Update**: `UPDATE /users/u1` modifying `role` from `"user"` to `"admin"`.
3. **Shadow Field Injection on User**: `CREATE /users/u1` with extra ghost field `isVerified: true`.
4. **Cross-User PII Read**: `GET /users/u2` while signed in as `u1`.
5. **Unverified Admin Email Spoof**: `CREATE /templates/t1` with `email: "febyanputrah14@gmail.com"` and `email_verified: false`.
6. **Non-Admin Template Creation**: `CREATE /templates/t1` as standard user `u1`.
7. **Oversized Path ID Poisoning**: `CREATE /orders/<200-char-junk-id>` exceeding 128 chars or containing invalid symbols.
8. **Order Identity Spoofing**: `CREATE /orders/ord1` as `u1` with `buyerUid: "u2"`.
9. **State Shortcutting on Create**: `CREATE /orders/ord1` directly with `status: "paid"`.
10. **Price Tampering During Payment Confirmation**: `UPDATE /orders/ord1` changing `status` to `"paid"` AND `totalAmount` to `1`.
11. **Terminal State Mutation**: `UPDATE /orders/ord1` as buyer after `status` is already `"paid"`.
12. **Unscoped Orders Scraping**: `LIST /orders` as regular user without `where('buyerUid', '==', uid)`.
