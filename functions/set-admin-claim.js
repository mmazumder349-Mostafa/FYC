const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

initializeApp();

async function main() {
  const adminId = process.argv[2] || process.env.ADMIN_LOGIN_ID || '4405430';
  const password = process.env.ADMIN_PASSWORD;

  if (!/^\\d{5,12}$/.test(adminId)) {
    throw new Error('ADMIN_LOGIN_ID must contain 5–12 digits.');
  }
  if (!password || password.length < 12) {
    throw new Error('Set ADMIN_PASSWORD in your shell environment (minimum 12 characters). Never commit it to Git.');
  }

  const auth = getAuth();
  const email = `${adminId}@admins.fyc.invalid`;
  let user;

  try {
    user = await auth.getUserByEmail(email);
    user = await auth.updateUser(user.uid, { password, disabled: false });
  } catch (error) {
    if (error.code !== 'auth/user-not-found') throw error;
    user = await auth.createUser({
      email,
      password,
      displayName: 'FYC Administrator',
      emailVerified: true,
      disabled: false,
    });
  }

  await auth.setCustomUserClaims(user.uid, {
    ...(user.customClaims || {}),
    admin: true,
    adminLoginId: adminId,
  });

  console.log(`Admin account provisioned: ${adminId} (UID: ${user.uid}). Password was not printed.`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
