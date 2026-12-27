/**
 * site-config.js — settings the site owner fills in.
 *
 * privacyEmail: the mailbox for privacy and account-deletion requests. Leave empty until it exists;
 *   pages then point to the contact details in privacy.html instead.
 * accountDeletionEnabled: set to true only after the delete-account Edge Function is deployed
 *   (supabase/functions/delete-account). Until then the account page asks users to request deletion
 *   by email, matching the Privacy Policy.
 */
window.SITE_CONFIG = {
  privacyEmail: 'nikita.konoplev@pec.it',
  accountDeletionEnabled: false,
};
