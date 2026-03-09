/* ============================================
   EMERALD LOUNGE — App Logic & Database
   Uses localStorage for persistent storage
   ============================================ */

const DB = {
  // ---- Storage helpers ----
  _get(key) {
    try { return JSON.parse(localStorage.getItem(key)) || null; }
    catch { return null; }
  },
  _set(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  },

  // ---- Initialize default data ----
  init() {
    if (!this._get('el_members')) this._set('el_members', []);
    if (!this._get('el_admin')) {
      this._set('el_admin', { username: 'admin', password: 'admin' });
    }
  },

  // ---- Member CRUD ----
  getMembers() {
    return this._get('el_members') || [];
  },

  getMemberByEmail(email) {
    return this.getMembers().find(m => m.email.toLowerCase() === email.toLowerCase());
  },

  getMemberById(id) {
    return this.getMembers().find(m => m.id === id);
  },

  addMember(member) {
    const members = this.getMembers();
    member.id = 'M' + Date.now() + Math.random().toString(36).substr(2, 4);
    member.createdAt = new Date().toISOString();
    member.status = 'pending'; // pending, approved, rejected
    member.lastLogin = null;
    members.push(member);
    this._set('el_members', members);
    return member;
  },

  updateMember(id, updates) {
    const members = this.getMembers();
    const idx = members.findIndex(m => m.id === id);
    if (idx === -1) return null;
    members[idx] = { ...members[idx], ...updates };
    this._set('el_members', members);
    return members[idx];
  },

  deleteMember(id) {
    const members = this.getMembers().filter(m => m.id !== id);
    this._set('el_members', members);
  },

  // ---- Auth ----
  login(email, password) {
    // Check admin
    const admin = this._get('el_admin');
    if (email === admin.username && password === admin.password) {
      const session = { role: 'admin', username: 'admin', loggedInAt: new Date().toISOString() };
      this._set('el_session', session);
      return { success: true, role: 'admin' };
    }
    // Check member
    const member = this.getMemberByEmail(email);
    if (!member) return { success: false, error: 'No account found with that email.' };
    if (member.password !== password) return { success: false, error: 'Incorrect password.' };
    if (member.status === 'pending') return { success: false, error: 'Your membership is pending approval.' };
    if (member.status === 'rejected') return { success: false, error: 'Your membership application was declined.' };

    this.updateMember(member.id, { lastLogin: new Date().toISOString() });
    const session = { role: 'member', memberId: member.id, loggedInAt: new Date().toISOString() };
    this._set('el_session', session);
    return { success: true, role: 'member' };
  },

  signup(data) {
    if (this.getMemberByEmail(data.email)) {
      return { success: false, error: 'An account with this email already exists.' };
    }
    const member = this.addMember({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      password: data.password,
      phone: data.phone || '',
      dob: data.dob || '',
      notes: data.notes || ''
    });
    return { success: true, member };
  },

  getSession() {
    return this._get('el_session');
  },

  logout() {
    localStorage.removeItem('el_session');
  },

  getCurrentMember() {
    const session = this.getSession();
    if (!session || session.role !== 'member') return null;
    return this.getMemberById(session.memberId);
  },

  // ---- Stats ----
  getStats() {
    const members = this.getMembers();
    return {
      total: members.length,
      approved: members.filter(m => m.status === 'approved').length,
      pending: members.filter(m => m.status === 'pending').length,
      rejected: members.filter(m => m.status === 'rejected').length
    };
  }
};

DB.init();

// ---- Page guard helpers ----
function requireAuth(role) {
  const session = DB.getSession();
  if (!session) { window.location.href = 'auth.html'; return false; }
  if (role && session.role !== role) {
    window.location.href = session.role === 'admin' ? 'admin.html' : 'member.html';
    return false;
  }
  return true;
}

function redirectIfLoggedIn() {
  const session = DB.getSession();
  if (session) {
    window.location.href = session.role === 'admin' ? 'admin.html' : 'member.html';
    return true;
  }
  return false;
}
