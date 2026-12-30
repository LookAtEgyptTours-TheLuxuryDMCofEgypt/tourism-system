// ============================================================
// سكريبت المسح النهائي لكل بيانات النظام من Firestore.
// بيتشغل مرة واحدة بس عن طريق GitHub Action يوم 01/01/2027،
// وبعد ما يخلص، الـ Action بيحذف الملف ده نفسه من الريبو.
//
// الحذف هنا حذف فعلي (hard delete) من قاعدة البيانات مباشرة،
// مش "isDeleted: true" زي سلة المحذوفات العادية جوه النظام،
// يعني مفيش استرجاع ممكن بعده من جوه النظام نفسه.
// ============================================================

import admin from 'firebase-admin';

const COLLECTIONS = [
  'settlement_records',
  'shop_balances',
  'shop_directory',
  'credit_balances',
  'aviation_records',
  'ticket_records',
  'ticket_attractions',
  'tax_discount_records',
  'audit_log'
];

const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!serviceAccountJson) {
  console.error('Missing FIREBASE_SERVICE_ACCOUNT secret.');
  process.exit(1);
}

const serviceAccount = JSON.parse(serviceAccountJson);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function deleteCollection(collectionPath, batchSize = 300) {
  const collectionRef = db.collection(collectionPath);
  let total = 0;
  for (;;) {
    const snapshot = await collectionRef.limit(batchSize).get();
    if (snapshot.empty) break;
    const batch = db.batch();
    snapshot.docs.forEach((docSnap) => batch.delete(docSnap.ref));
    await batch.commit();
    total += snapshot.size;
    if (snapshot.size < batchSize) break;
  }
  console.log(`Deleted ${total} documents from "${collectionPath}"`);
}

(async () => {
  for (const col of COLLECTIONS) {
    await deleteCollection(col);
  }
  console.log('All data permanently deleted. No recovery is possible from this action.');
})();
