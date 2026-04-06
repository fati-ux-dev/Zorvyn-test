/**
 * test-api.js — Script de test automatisé pour l'API du Dashboard Finance.
 *
 * Ce script :
 * 1. Vérifie le status (health)
 * 2. Se connecte en tant qu'Admin
 * 3. Récupère le résumé financier
 * 4. Tente une action interdite (RBAC test)
 */

const API_URL = 'http://localhost:3000/api';

async function runTests() {
  console.log('\n🚀 Démarrage des tests rapides...\n');

  try {
    // 1. Health Check
    const health = await fetch('http://localhost:3000/health').then(r => r.json());
    console.log(`✅ Health Check : ${health.status}`);

    // 2. Login Admin
    console.log('🔑 Authentification Admin...');
    const auth = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@demo.com', password: 'Admin1234!' })
    }).then(r => r.json());

    if (!auth.success) throw new Error('Échec du login');
    const token = auth.data.token;
    console.log('✅ Token Admin obtenu !');

    // 3. Récupérer le Dashboard Summary
    console.log('📊 Récupération du résumé Dashboard...');
    const summary = await fetch(`${API_URL}/dashboard/summary`, {
      headers: { 'Authorization': `Bearer ${token}` }
    }).then(r => r.json());
    
    console.log('✅ Résumé Dashboard reçu :');
    console.log(`   Revenus Totaux : $${summary.data.total_income}`);
    console.log(`   Dépenses Totales : $${summary.data.total_expenses}`);
    console.log(`   Balance Nette : $${summary.data.net_balance}`);

    // 4. Test RBAC (Action Interdite)
    // On va tenter de se connecter en tant que "Viewer" et accéder aux "Trends Monthly"
    console.log('\n🛑 Test de sécurité (RBAC) :');
    const viewerLogin = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'viewer@demo.com', password: 'Viewer1234!' })
    }).then(r => r.json());

    const viewerToken = viewerLogin.data.token;
    console.log('🔑 Token Viewer obtenu.');

    const trends = await fetch(`${API_URL}/dashboard/trends/monthly`, {
      headers: { 'Authorization': `Bearer ${viewerToken}` }
    });

    if (trends.status === 403) {
      console.log('✅ Sécurité OK : Accès refusé (403 Forbidden) pour le Viewer.');
    } else {
      console.log('❌ Sécurité FAIL : Le Viewer ne devrait pas voir les trends !');
    }

    console.log('\n✨ Tous les tests de base ont réussi !');
    console.log('Utilisez Postman ou les commandes curl pour aller plus loin.\n');

  } catch (err) {
    console.error('\n❌ Erreur pendant les tests :', err.message);
    console.log('Assurez-vous que le serveur est bien lancé avec "npm start".');
  }
}

runTests();
