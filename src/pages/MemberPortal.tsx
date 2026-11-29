import { useEffect, useState, type FormEvent } from 'react';
import { Award, Bell, BookOpen, Calendar, CheckCircle2, Lock, LogOut, Mail, MapPin, MessageCircle, Phone, ShieldCheck, User } from 'lucide-react';
import { apiFetch, setAuthToken } from '../lib/api';
import { ORG_INFO } from '../shared/constants';
import { EmblemImage } from '../components/BrandMark';
import type { AuthUserSummary } from '../components/HeaderFooter';

interface MemberPortalProps {
  user: AuthUserSummary;
  onRefreshUser: () => void;
  onLoggedOut: () => void;
  onSwitchToAdmin: () => void;
}

export function MemberPortal({ user, onRefreshUser, onLoggedOut, onSwitchToAdmin }: MemberPortalProps) {
  const [section, setSection] = useState<'overview' | 'profile' | 'activity' | 'requests' | 'security'>('overview');
  const [dashboard, setDashboard] = useState<any>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<number>(0);

  const [profileForm, setProfileForm] = useState({
    fullName: user.fullName,
    phone: '',
    address: '',
    city: '',
    emergencyContact: '',
    bio: '',
    skills: '',
    availability: '',
  });
  const [volHoursForm, setVolHoursForm] = useState({ activityDate: new Date().toISOString().slice(0, 10), hours: '2', notes: '' });
  const [verifyTokenInput, setVerifyTokenInput] = useState('');
  const [mfaPin, setMfaPin] = useState('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const canAccessAdmin = user.roles.includes('super_administrator') || user.permissions.includes('admin.portal.view');

  const loadMemberData = () => {
    apiFetch<any>('/api/member/dashboard')
      .then((data) => {
        setDashboard(data);
        if (data.profile) {
          setProfileForm({
            fullName: user.fullName,
            phone: data.profile.phone || '',
            address: data.profile.address || '',
            city: data.profile.city || '',
            emergencyContact: data.profile.emergency_contact || '',
            bio: data.profile.bio || '',
            skills: data.profile.skills || '',
            availability: data.profile.availability || '',
          });
        }
      })
      .catch(() => {});

    apiFetch<{ sessions: any[]; currentSessionId: number }>('/api/auth/sessions')
      .then((res) => {
        setSessions(res.sessions);
        setCurrentSessionId(res.currentSessionId);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadMemberData();
  }, [user.id]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      await apiFetch('/api/member/profile', { method: 'PUT', body: JSON.stringify(profileForm) });
      setNotice({ type: 'success', text: 'Profile updated successfully.' });
      onRefreshUser();
      loadMemberData();
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleLogVolunteerHours = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      await apiFetch('/api/volunteers/hours', {
        method: 'POST',
        body: JSON.stringify({
          activityDate: volHoursForm.activityDate,
          hours: Number(volHoursForm.hours),
          notes: volHoursForm.notes,
        }),
      });
      setVolHoursForm({ activityDate: new Date().toISOString().slice(0, 10), hours: '2', notes: '' });
      setNotice({ type: 'success', text: 'Volunteer hours logged and awaiting Volunteer Coordinator verification.' });
      loadMemberData();
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleVerifyEmail = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      await apiFetch('/api/auth/verify-email', { method: 'POST', body: JSON.stringify({ token: verifyTokenInput }) });
      setVerifyTokenInput('');
      setNotice({ type: 'success', text: 'Email address verified.' });
      onRefreshUser();
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleToggleMfa = async (enable: boolean) => {
    setNotice(null);
    try {
      await apiFetch('/api/auth/mfa', {
        method: 'POST',
        body: JSON.stringify({ enable, securityPin: mfaPin }),
      });
      setMfaPin('');
      setNotice({ type: 'success', text: enable ? 'MFA enabled for your account.' : 'MFA disabled.' });
      onRefreshUser();
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleRevokeSession = async (sessionId: number) => {
    await apiFetch(`/api/auth/sessions/${sessionId}/revoke`, { method: 'POST' });
    loadMemberData();
  };

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAuthToken(null);
    onLoggedOut();
  };

  const unreadNotifs = (dashboard?.notifications || []).filter((n: any) => !n.is_read).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Luxury Navy/Garden Green Member Header Card */}
      <div className="glass-navy relative overflow-hidden rounded-3xl p-5 sm:p-8 text-[#F9F5E6]">
        <div className="gold-hairline absolute inset-x-10 top-0 opacity-80" />
        <div className="flex flex-col gap-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3.5 sm:items-center sm:gap-4">
            <EmblemImage sizeClass="h-11 w-11 sm:h-14 sm:w-14 shrink-0" variant="darkSurface" />
            <div className="min-w-0">
              <p className="break-words font-mono text-[11px] sm:text-xs font-semibold tracking-wider text-[#D4AF37]">
                {ORG_INFO.legalName} · {ORG_INFO.platformName} · {dashboard?.membership?.member_code || 'Community Account'}
              </p>
              <h1 className="mt-1 break-words font-serif text-[clamp(1.45rem,5vw,1.9rem)] font-bold text-white">
                Welcome, {user.fullName}
              </h1>
              <p className="mt-1 break-words text-xs text-[#F9F5E6]/80">
                {ORG_INFO.purposeStatement} · Roles: {user.roles.join(' · ')} · {user.emailVerified ? 'Email Verified' : 'Email Unverified'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {canAccessAdmin && (
              <button
                type="button"
                onClick={onSwitchToAdmin}
                className="btn-gold-glow w-full sm:w-auto rounded-xl bg-[#0B6B2B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#074C1E]"
              >
                Open Administration Portal
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/45 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { key: 'overview', label: `Overview (${unreadNotifs} unread)` },
          { key: 'profile', label: 'My Profile' },
          { key: 'activity', label: 'Programs, Events & Learning' },
          { key: 'requests', label: 'Prayer, Care & Donations' },
          { key: 'security', label: 'Security & Sessions' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setSection(tab.key as any)}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all sm:px-4 ${
              section === tab.key
                ? 'bg-[#0B6B2B] text-white ring-1 ring-[#D4AF37]/70 shadow-sm'
                : 'border border-[#0C2D58]/15 bg-white/85 text-[#0C2D58] hover:border-[#D4AF37]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {notice && (
        <div
          className={`mt-6 rounded-xl border px-4 py-3 text-sm ${
            notice.type === 'success'
              ? 'border-[#0B6B2B]/30 bg-[#0B6B2B]/10 text-[#0B6B2B]'
              : 'border-red-300 bg-red-50 text-red-800'
          }`}
        >
          {notice.text}
        </div>
      )}

      {section === 'overview' && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-[#0C2D58]/70">
                <span>Registered Events</span>
                <Calendar className="h-4 w-4 text-[#0B6B2B]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold text-[#0B6B2B] tabular-nums">
                {dashboard?.eventRegistrations?.length || 0}
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-[#0C2D58]/70">
                <span>Enrolled Courses</span>
                <BookOpen className="h-4 w-4 text-[#0C2D58]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold text-[#0C2D58] tabular-nums">
                {dashboard?.courseEnrollments?.length || 0}
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-[#0C2D58]/70">
                <span>Earned Certificates</span>
                <Award className="h-4 w-4 text-[#B08D22]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold text-[#B08D22] tabular-nums">
                {dashboard?.certificates?.length || 0}
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-[#0C2D58]/70">
                <span>Donation Records</span>
                <ShieldCheck className="h-4 w-4 text-[#0B6B2B]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold text-[#0B6B2B] tabular-nums">
                {dashboard?.donations?.length || 0}
              </p>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <div className="flex items-center gap-2 border-b border-[#D4AF37]/25 pb-3">
              <Bell className="h-4 w-4 text-[#0B6B2B]" />
              <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Notifications &amp; Stewardship Updates</h2>
            </div>
            <div className="mt-4 divide-y divide-[#0C2D58]/10">
              {(dashboard?.notifications || []).length === 0 ? (
                <p className="py-4 text-sm text-[#0C2D58]/70">No notifications yet.</p>
              ) : (
                dashboard.notifications.map((n: any) => (
                  <div key={n.id} className="flex flex-col items-start justify-between gap-3 py-3.5 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0C2D58]">{n.title}</p>
                      <p className="text-xs text-[#0C2D58]/75">{n.message}</p>
                      <p className="mt-1 font-mono text-[11px] text-[#0C2D58]/50">
                        {n.channel} · {n.delivery_status} · {n.created_at}
                      </p>
                    </div>
                    {!n.is_read && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/member/notifications/${n.id}/read`, { method: 'POST' });
                          loadMemberData();
                        }}
                        className="shrink-0 rounded-lg border border-[#0B6B2B]/35 bg-white px-3 py-1.5 text-xs font-medium text-[#0B6B2B] hover:bg-[#0B6B2B]/5"
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <h2 className="font-serif text-lg font-semibold text-[#0C2D58]">
              Official Organization Support ({ORG_INFO.legalName})
            </h2>
            <p className="mt-1 text-xs text-[#0C2D58]/75">
              DBA: {ORG_INFO.operatingName} · Reg. No. {ORG_INFO.regNumber}
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              <div className="flex items-center gap-2.5 rounded-xl border border-[#D4AF37]/30 bg-[#FCFBF5] p-3.5 text-[#0C2D58]">
                <User className="h-4 w-4 text-[#0B6B2B] shrink-0" />
                <div>
                  <p className="font-semibold">Contact Person</p>
                  <p>{ORG_INFO.contactPerson}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl border border-[#D4AF37]/30 bg-[#FCFBF5] p-3.5 text-[#0C2D58] sm:col-span-2">
                <MapPin className="h-4 w-4 text-[#B08D22] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Office Address</p>
                  <p>{ORG_INFO.officeAddress}</p>
                </div>
              </div>
              <a
                href={ORG_INFO.mobilePhoneTel}
                className="flex items-center gap-2.5 rounded-xl border border-[#D4AF37]/30 bg-[#FCFBF5] p-3.5 text-[#0C2D58] hover:border-[#0B6B2B]"
              >
                <Phone className="h-4 w-4 text-[#0B6B2B] shrink-0" />
                <div>
                  <p className="font-semibold">Mobile Phone</p>
                  <p className="font-mono">{ORG_INFO.mobilePhone}</p>
                </div>
              </a>
              <a
                href={ORG_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-xl border border-[#43B649]/35 bg-[#FCFBF5] p-3.5 text-[#0C2D58] hover:border-[#0B6B2B]"
              >
                <MessageCircle className="h-4 w-4 text-[#43B649] shrink-0" />
                <div>
                  <p className="font-semibold">Official WhatsApp</p>
                  <p className="font-mono">{ORG_INFO.whatsappNumber}</p>
                </div>
              </a>
              <a
                href={ORG_INFO.emailMailto}
                className="flex items-center gap-2.5 rounded-xl border border-[#D4AF37]/30 bg-[#FCFBF5] p-3.5 text-[#0C2D58] hover:border-[#0B6B2B]"
              >
                <Mail className="h-4 w-4 text-[#B08D22] shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold">Official Email</p>
                  <p className="truncate">{ORG_INFO.email}</p>
                </div>
              </a>
            </div>
          </div>
        </div>
      )}

      {section === 'profile' && (
        <form onSubmit={handleSaveProfile} className="glass-panel mt-6 rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Personal &amp; Volunteer Profile</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#0C2D58]">Full Name</label>
              <input
                type="text"
                value={profileForm.fullName}
                onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0C2D58]">Phone Number</label>
              <input
                type="text"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0C2D58]">City / Municipality</label>
              <input
                type="text"
                value={profileForm.city}
                onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0C2D58]">Emergency Contact</label>
              <input
                type="text"
                value={profileForm.emergencyContact}
                onChange={(e) => setProfileForm({ ...profileForm, emergencyContact: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#0C2D58]">Skills &amp; Ministry Interests</label>
            <input
              type="text"
              value={profileForm.skills}
              onChange={(e) => setProfileForm({ ...profileForm, skills: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#0C2D58]">Availability</label>
            <input
              type="text"
              value={profileForm.availability}
              onChange={(e) => setProfileForm({ ...profileForm, availability: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3.5 py-2.5 text-sm"
            />
          </div>
          <button type="submit" className="btn-gold-glow w-full sm:w-auto min-h-11 rounded-xl bg-[#0B6B2B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#074C1E]">
            Save Profile
          </button>
        </form>
      )}

      {section === 'activity' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="glass-panel rounded-2xl p-6">
            <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">My Courses &amp; Certificates</h2>
            <div className="mt-4 space-y-4">
              {(dashboard?.courseEnrollments || []).length === 0 ? (
                <p className="text-sm text-[#0C2D58]/70">No course enrollments yet.</p>
              ) : (
                dashboard.courseEnrollments.map((ce: any) => {
                  const pct = Math.max(0, Math.min(100, Number(ce.progress_percent) || 0));
                  return (
                    <div key={ce.id} className="border-t border-[#D4AF37]/25 pt-3">
                      <div className="flex items-center justify-between text-xs text-[#0C2D58]/70">
                        <span className="font-mono">{ce.course_code}</span>
                        <span className="font-mono font-semibold text-[#B08D22] tabular-nums">{pct}%</span>
                      </div>
                      <p className="mt-1 font-medium text-[#0C2D58]">{ce.course_title}</p>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#0C2D58]/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#0B6B2B] via-[#43B649] to-[#D4AF37] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
              {(dashboard?.certificates || []).map((cert: any) => (
                <div key={cert.id} className="rounded-xl border border-[#D4AF37]/45 bg-[#F9F5E6] p-3.5">
                  <p className="text-xs font-mono text-[#B08D22]">{cert.certificate_code}</p>
                  <p className="font-semibold text-[#0C2D58]">{cert.title}</p>
                  <p className="text-xs text-[#0C2D58]/70">Issued {cert.issued_at.slice(0, 10)}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Volunteer Hours</h2>
            {dashboard?.volunteerRecord ? (
              <form onSubmit={handleLogVolunteerHours} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="date"
                    required
                    value={volHoursForm.activityDate}
                    onChange={(e) => setVolHoursForm({ ...volHoursForm, activityDate: e.target.value })}
                    className="rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    required
                    min={0.5}
                    step={0.5}
                    value={volHoursForm.hours}
                    onChange={(e) => setVolHoursForm({ ...volHoursForm, hours: e.target.value })}
                    className="rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Activity notes"
                  value={volHoursForm.notes}
                  onChange={(e) => setVolHoursForm({ ...volHoursForm, notes: e.target.value })}
                  className="w-full rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3 py-2 text-sm"
                />
                <button type="submit" className="btn-gold-glow rounded-xl bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white">
                  Log Volunteer Hours
                </button>
              </form>
            ) : (
              <p className="text-sm text-[#0C2D58]/70">
                Register on the Volunteer page with your account email to log service hours.
              </p>
            )}
            <div className="divide-y divide-[#0C2D58]/10">
              {(dashboard?.volunteerHours || []).map((vh: any) => (
                <div key={vh.id} className="flex items-center justify-between py-2.5 text-xs">
                  <span>{vh.activity_date} · {vh.notes || 'Service'}</span>
                  <span className="font-mono tabular-nums text-[#0B6B2B]">
                    {vh.hours} hrs · {vh.verified_at ? 'Verified' : 'Pending'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'requests' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="glass-panel rounded-2xl p-6">
            <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">My Private Prayer &amp; Care Requests</h2>
            <div className="mt-4 space-y-3">
              {(dashboard?.prayerRequests || []).length === 0 ? (
                <p className="text-sm text-[#0C2D58]/70">No prayer requests submitted under your account.</p>
              ) : (
                dashboard.prayerRequests.map((pr: any) => (
                  <div key={pr.id} className="border-t border-[#D4AF37]/25 pt-3">
                    <p className="text-xs text-[#0B6B2B]">{pr.request_category} · Status: {pr.status}</p>
                    <p className="mt-1 text-sm text-[#0C2D58]">{pr.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">My Donation History</h2>
            <div className="mt-4 space-y-3">
              {(dashboard?.donations || []).length === 0 ? (
                <p className="text-sm text-[#0C2D58]/70">No donation records found for your account email.</p>
              ) : (
                dashboard.donations.map((d: any) => (
                  <div key={d.id} className="border-t border-[#D4AF37]/25 pt-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-[#0C2D58]">{d.category}</span>
                      <span className="font-mono font-semibold text-[#0B6B2B] tabular-nums">
                        ₱{Number(d.amount_php).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-[#0C2D58]/65">
                      Status: {d.status} · Ref: {d.reference_code} {d.receipt_number ? `· Receipt: ${d.receipt_number}` : ''}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {section === 'security' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="glass-panel min-w-0 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#0B6B2B]" />
              <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Account Security</h2>
            </div>

            {!user.emailVerified ? (
              <form onSubmit={handleVerifyEmail} className="space-y-2 border-t border-[#D4AF37]/25 pt-4">
                <p className="text-xs font-medium text-[#0C2D58]">Verify Email Address</p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    required
                    placeholder="Enter verification code"
                    value={verifyTokenInput}
                    onChange={(e) => setVerifyTokenInput(e.target.value)}
                    className="w-full min-w-0 flex-1 rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3 py-2 text-sm"
                  />
                  <button type="submit" className="btn-gold-glow w-full sm:w-auto shrink-0 rounded-xl bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white">
                    Verify
                  </button>
                </div>
              </form>
            ) : (
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#0B6B2B]">
                <CheckCircle2 className="h-4 w-4" />
                Email address verified
              </p>
            )}

            <div className="border-t border-[#D4AF37]/25 pt-4 space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#0C2D58]">
                <Lock className="h-3.5 w-3.5" />
                Multi-Factor Authentication: {user.mfaEnabled ? 'Enabled' : 'Disabled'}
              </p>
              {!user.mfaEnabled ? (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="password"
                    placeholder="Set 6+ char MFA code"
                    value={mfaPin}
                    onChange={(e) => setMfaPin(e.target.value)}
                    className="w-full min-w-0 flex-1 rounded-xl border border-[#0C2D58]/20 bg-white/90 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => handleToggleMfa(true)}
                    className="w-full sm:w-auto shrink-0 rounded-xl bg-[#0C2D58] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Enable MFA
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleToggleMfa(false)}
                  className="rounded-xl border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700"
                >
                  Disable MFA
                </button>
              )}
            </div>
          </div>

          <div className="glass-panel min-w-0 rounded-2xl p-5 sm:p-6">
            <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Active &amp; Recent Sessions</h2>
            <div className="mt-4 divide-y divide-[#0C2D58]/10">
              {sessions.map((s) => (
                <div key={s.id} className="flex flex-col items-start justify-between gap-2.5 py-3 text-xs sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <p className="font-medium text-[#0C2D58]">
                      Session #{s.id} {s.id === currentSessionId ? '(Current)' : ''}
                    </p>
                    <p className="break-words text-[#0C2D58]/60">{s.user_agent?.slice(0, 60) || 'Browser Session'}</p>
                    <p className="text-[#0C2D58]/50">Created {s.created_at}</p>
                  </div>
                  {s.revoked_at ? (
                    <span className="text-red-700">Revoked</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRevokeSession(s.id)}
                      className="shrink-0 rounded-lg border border-[#0C2D58]/20 px-2.5 py-1.5 font-medium text-[#0C2D58] hover:bg-red-50 hover:text-red-700"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
