const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

initializeApp();

async function main() {
  const adminId = process.argv[2];
  if (!adminId || !/^\\d{5,12}$/.test(adminId)) {
    console.error('Usage: npm run set-admin -- ADMIN_LOGIN_ID (5-12 digits)');
    process.exit(1);
  }
  const auth = getAuth();
  const email = `${adminId}@admins.fyc.invalid`;
  const user = await auth.getUserByEmail(email);
  const claims = { ...(user.customClaims || {}), admin: true };
  await auth.setCustomUserClaims(user.uid, claims);
  console.log(`Admin access granted to ${user.uid} (${user.email || user.phoneNumber || 'account'}).`);
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
