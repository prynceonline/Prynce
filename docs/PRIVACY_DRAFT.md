# ACTIVE — Privacy policy draft

Status: draft only. A monitored privacy/support email and the operator's legal identity must be confirmed before publishing this document or submitting store metadata.

## 1. What ACTIVE does

ACTIVE is an app-discovery catalogue for the PRYNCE ecosystem. Public browsing does not require an account. Developer accounts are optional and are used to submit app listings and private release files for review.

## 2. Information collected

### Public browsing
- Saved app IDs are stored locally in the user's browser/device storage.
- The catalogue search and category filters operate in the app; they do not require account registration.
- Do not collect precise location, contacts, SMS, call logs or unrelated device identifiers for catalogue browsing.

### Developer accounts
When a person creates a developer account, ACTIVE uses Supabase Auth to process the email address and authentication credentials. The Developer Hub may also store:
- Developer or studio display name.
- App listing name, package ID, category, website URL, source repository URL and submitted description/notes.
- Private Android APK upload metadata, including file name, size, MIME type, review status and checksum when calculated.
- Submission and review timestamps and reviewer notes.

The actual APK file is stored in a private Supabase Storage bucket and is not made publicly downloadable by the upload workflow.

## 3. How information is used

Information is used to authenticate developers, receive and review submissions, communicate review outcomes, maintain release provenance, protect the service and process account deletion requests.

ACTIVE does not sell personal information. Do not add advertising or analytics SDKs without updating this policy and the store privacy disclosures.

## 4. Service providers

Developer authentication, database records, private file storage and server-side account operations are provided through Supabase. The public catalogue is hosted through GitHub Pages. Their processing terms and applicable privacy/security documentation should be reviewed before publication.

## 5. Retention and deletion

Developers can initiate account deletion inside the Developer Hub. The deletion process removes the developer's Supabase Auth account, developer profile, app submissions, upload metadata and private uploaded APK files. Moderation audit events are retained where needed for platform security and accountability; an account deletion detaches the live user reference while retaining a pseudonymous audit identifier.

A user may contact the privacy contact below for questions or additional privacy requests.

## 6. Security

ACTIVE uses row-level security for developer records, private storage access, authenticated server-side administrative functions and restricted release workflows. No security control guarantees absolute protection. Private APK files must remain quarantined until verification and approval are complete.

## 7. Children's privacy

ACTIVE is not designed specifically for children. The operator must complete the applicable age-rating and audience declarations before store submission.

## 8. Changes to this policy

This policy may be updated when ACTIVE adds new features, integrations or data processing. The effective date must be updated whenever a revised policy is published.

## 9. Contact

Privacy and support email: **[OWNER MUST PROVIDE A MONITORED EMAIL ADDRESS]**

Operator / publisher legal name: **[OWNER MUST CONFIRM THE PUBLISHER NAME]**

Do not publish this draft until the placeholders are replaced with verified contact and operator details.
