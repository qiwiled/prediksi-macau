/**
 * database.js
 * Modul pengelola database untuk aplikasi Prediksi Angka Macau (4D & 5D).
 * Mendukung pemuatan database.json dan penyimpanan otomatis ke localStorage.
 */
const MacauDB = {
  REMOTE_JSON_URL: './database.json',
  KEYS: {
    H4D: 'prediksi_macau_history_v1',
    H5D: 'prediksi_macau_5d_history_v1',
    GH_CONFIG: 'prediksi_macau_gh_config_v1'
  },
  saveGitHubConfig(config) {
    try { localStorage.setItem(this.KEYS.GH_CONFIG, JSON.stringify(config)); }
    catch (err) { console.error('Gagal menyimpan konfigurasi GitHub:', err); }
  },
  getGitHubConfig() {
    const fallback = { owner: '', repo: '', branch: 'main', path: 'database.json', token: '' };
    try { return JSON.parse(localStorage.getItem(this.KEYS.GH_CONFIG)) || fallback; }
    catch { return fallback; }
  },
  async syncToGitHub() {
    const cfg = this.getGitHubConfig();
    if (!cfg.owner || !cfg.repo || !cfg.token) throw new Error('Pengaturan GitHub (Username, Repo, dan PAT) belum lengkap.');
    const path = cfg.path || 'database.json';
    const branch = cfg.branch || 'main';
    const apiUrl = `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${path}`;
    const headers = { Authorization: `Bearer ${cfg.token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' };
    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers, cache: 'no-store' });
    let sha = null;
    if (getRes.ok) sha = (await getRes.json()).sha;
    else if (getRes.status !== 404) {
      const error = await getRes.json().catch(() => ({}));
      throw new Error(error.message || `Gagal membaca file di GitHub (Status ${getRes.status})`);
    }
    const payload = {
      metadata: { appName: 'Prediksi Angka Macau', version: '1.0.0', description: 'Database riwayat input angka Macau 4D dan 5D', lastUpdated: new Date().toISOString() },
      history4D: this.get4D(), history5D: this.get5D()
    };
    const content = btoa(unescape(encodeURIComponent(JSON.stringify(payload, null, 2))));
    const body = { message: `Update database.json - ${new Date().toLocaleString('id-ID')}`, content, branch };
    if (sha) body.sha = sha;
    const putRes = await fetch(apiUrl, { method: 'PUT', headers, body: JSON.stringify(body) });
    if (!putRes.ok) {
      const error = await putRes.json().catch(() => ({}));
      throw new Error(error.message || `Gagal menyimpan ke GitHub (Status ${putRes.status})`);
    }
    return putRes.json();
  },
  async initFromJSON() {
    try {
      const response = await fetch(this.REMOTE_JSON_URL, { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data = await response.json();
      if (!this.get4D().length && Array.isArray(data.history4D) && data.history4D.length) this.save4D(data.history4D);
      if (!this.get5D().length && Array.isArray(data.history5D) && data.history5D.length) this.save5D(data.history5D);
    } catch (error) {
      console.warn('Menggunakan localStorage lokal (database.json belum tersedia atau dibuka offline):', error.message);
    }
    return { history4D: this.get4D(), history5D: this.get5D() };
  },
  get4D() { try { return JSON.parse(localStorage.getItem(this.KEYS.H4D)) || []; } catch { return []; } },
  save4D(data) { try { localStorage.setItem(this.KEYS.H4D, JSON.stringify(data)); } catch (err) { console.error('Gagal menyimpan data 4D:', err); } },
  get5D() { try { return JSON.parse(localStorage.getItem(this.KEYS.H5D)) || []; } catch { return []; } },
  save5D(data) { try { localStorage.setItem(this.KEYS.H5D, JSON.stringify(data)); } catch (err) { console.error('Gagal menyimpan data 5D:', err); } },
  exportToJSON() {
    const payload = {
      metadata: { appName: 'Prediksi Angka Macau', version: '1.0.0', description: 'Database riwayat input angka Macau 4D dan 5D', lastUpdated: new Date().toISOString() },
      history4D: this.get4D(), history5D: this.get5D()
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url; link.download = 'database.json'; link.click(); URL.revokeObjectURL(url);
  }
};
if (typeof module !== 'undefined' && module.exports) module.exports = MacauDB;
