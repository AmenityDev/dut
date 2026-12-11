// Platform accounts of the transporters (company and individual).
// There is no self sign-up: the DNTT agent registers the transporter and the
// platform creates the account (login = e-mail address) with a temporary
// password sent by SMS or e-mail (simulated here). At the first sign-in the
// transporter must choose his own password and confirm his contact details.

// Space of a transporter: 'company' (entreprise) or 'individual' (particulier).
const spaceOf = (tr) => (tr && tr.kind === 'individual' ? 'individual' : 'company');
const artboardOf = (space) => (space === 'individual' ? 'sober/individual' : 'sober/transporter');
const pwdRules = (p, temp) => [
  ['auth_rule8', p.length >= 8],
  ['auth_ruleMix', /[A-Za-zÀ-ÿ]/.test(p) && /\d/.test(p)],
  ['auth_ruleTemp', !!p && p !== temp],
];

// Gate in front of a transporter space: sign-in, first sign-in, then the space.
const TransporterGate = ({ space, lang, setLang, children }) => {
  const s = useDut();
  const tid = (s.sessions || {})[space];
  const tr = tid ? sel.transporter(s, tid) : null;
  const acc = tid ? sel.account(s, tid) : null;
  if (!tr || (acc && acc.status === 'blocked')) return <LoginScreen space={space} lang={lang} setLang={setLang}/>;
  if (acc && acc.mustChange) return <FirstLoginScreen tid={tid} space={space} lang={lang} setLang={setLang}/>;
  return children(tid);
};

// Shell shared by the sign-in screens (same look as the spaces).
const AuthShell = ({ space, lang, setLang, children }) => (
  <div className="sober-root" style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#F7F3EB', color: '#161413', fontFamily: 'Inter, system-ui, sans-serif', fontSize: 13.5, lineHeight: 1.5, overflow: 'hidden', position: 'relative' }}>
    <FlagBar height={3}/>
    <header className="sober-topbar" style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 24px', background: '#FBF8F2', borderBottom: '1px solid #E5DDC9' }}>
      <GovBrand title={t('appName', lang)} subtitle={t(space === 'individual' ? 'auth_spaceIndividual' : 'auth_spaceCompany', lang)}/>
      <div style={{ flex: 1 }}/>
      {setLang && <div className="sober-topbar-user-text"><LangSwitch lang={lang} setLang={setLang}/></div>}
    </header>
    <main style={{ flex: 1, overflow: 'auto', padding: '28px 20px' }}>
      <div className="sober-grid-2" style={{ maxWidth: 1000, margin: '0 auto', display: 'grid', gridTemplateColumns: 'minmax(0, 1.05fr) minmax(0, 1fr)', gap: 22, alignItems: 'start' }}>{children}</div>
    </main>
  </div>
);

const PasswordInput = ({ value, onChange, lang, autoFocus, placeholder, name }) => {
  const [show, setShow] = React.useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <Input type={show ? 'text' : 'password'} value={value} onChange={onChange} autoFocus={autoFocus} placeholder={placeholder} name={name} autoComplete="off"/>
      <button type="button" onClick={() => setShow(x => !x)} aria-label={t(show ? 'auth_hide' : 'auth_show', lang)} title={t(show ? 'auth_hide' : 'auth_show', lang)}
        style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: 'flex', color: '#6B6557' }}><Icon name="eye" size={16}/></button>
    </div>
  );
};

// Simulated SMS or e-mail (identifiers, reset).
const SimulatedMessage = ({ msg, lang }) => {
  if (!msg) return null;
  if (msg.channel === 'sms') return (
    <div style={{ background: '#161413', color: '#F7F3EB', padding: 14, borderRadius: 10 }}>
      <div style={{ fontSize: 10.5, letterSpacing: '.12em', color: '#FCD116', textTransform: 'uppercase', marginBottom: 6, display: 'flex', gap: 6, alignItems: 'center' }}>
        <Icon name="chat" size={13}/> {t('msg_smsTo', lang)} {msg.to}, {fmtDT(msg.at)}
      </div>
      <div style={{ background: '#2A2520', borderRadius: '12px 12px 12px 2px', padding: '10px 12px', fontSize: 13, lineHeight: 1.5 }}>{msg.text}</div>
      <div style={{ fontSize: 10.5, color: '#9A9281', marginTop: 6 }}>{t('msg_simulated', lang)}</div>
    </div>
  );
  return (
    <div style={{ background: '#fff', border: '1px solid #DCD3BD' }}>
      <div style={{ padding: '10px 14px', borderBottom: '1px solid #E5DDC9', background: '#FBF8F2', fontSize: 12, lineHeight: 1.6 }}>
        <div><span style={{ color: '#6B6557' }}>{t('msg_from', lang)} </span>no-reply@{PLATFORM_URL}</div>
        <div><span style={{ color: '#6B6557' }}>{t('msg_to', lang)} </span>{msg.to}</div>
        <div><span style={{ color: '#6B6557' }}>{t('msg_subject', lang)} </span><b>{msg.subject}</b></div>
        <div style={{ color: '#9A9281', fontSize: 11 }}>{fmtDT(msg.at)}</div>
      </div>
      <div style={{ padding: 14, fontSize: 13, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{msg.text}</div>
      <div style={{ padding: '0 14px 10px', fontSize: 10.5, color: '#9A9281' }}>{t('msg_simulated', lang)}</div>
    </div>
  );
};

const DnttContactBox = ({ lang }) => (
  <div style={{ fontSize: 12, color: '#3A352D', lineHeight: 1.6 }}>
    <div style={{ fontWeight: 600 }}>{DNTT_HQ.name}</div>
    <div>{DNTT_HQ.address}</div>
    <div>{t('auth_greenLine', lang)} <b>{DNTT_HQ.greenLine}</b>, {DNTT_HQ.phone}, {DNTT_HQ.email}</div>
    <div style={{ color: '#6B6557' }}>{DNTT_HQ.hours}</div>
  </div>
);

// ─── Sign-in screen ────────────────────────────────────────────────
const LoginScreen = ({ space, lang, setLang }) => {
  const s = useDut();
  const toast = useToast();
  const prefill = (s.loginPrefill || {})[space] || '';
  const [view, setView] = React.useState('login'); // login | forgot | sent
  const [login, setLogin] = React.useState(prefill);
  const [pwd, setPwd] = React.useState('');
  const [err, setErr] = React.useState('');
  const [channel, setChannel] = React.useState('sms');
  const [result, setResult] = React.useState(null);
  React.useEffect(() => { if (prefill) { setLogin(prefill); setView('login'); setPwd(''); setErr(''); } }, [prefill]);
  const kind = space === 'individual' ? 'individual' : 'company';
  const submit = (e) => {
    e && e.preventDefault();
    const r = dutActions.login(space, login, pwd);
    if (!r.ok) { setErr(r.error); return; }
    setErr(''); setPwd('');
    toast(t(r.mustChange ? 'auth_toastFirst' : 'auth_toastWelcome', lang));
  };
  const forgot = (e) => {
    e && e.preventDefault();
    setResult(dutActions.forgotPassword(login, channel));
    setView('sent');
  };
  const samples = s.transporters.filter(x => x.kind === kind).map(x => ({ tr: x, acc: sel.account(s, x.id) })).filter(x => x.acc);
  return (
    <AuthShell space={space} lang={lang} setLang={setLang}>
      <section style={paperCard(true)}>
        {view === 'login' && (
          <form onSubmit={submit}>
            <div style={eyebrow}>{t('auth_kicker', lang)}</div>
            <h1 style={{ fontFamily: '"Crimson Pro", Georgia, serif', fontSize: 30, fontWeight: 500, margin: '4px 0 16px' }}>{t('auth_title', lang)}</h1>
            <Field label={t('auth_email', lang)}><Input type="email" value={login} onChange={v => { setLogin(v); setErr(''); }} placeholder="nom@exemple.gn" name="login" autoComplete="username"/></Field>
            <Field label={t('auth_password', lang)}><PasswordInput value={pwd} onChange={v => { setPwd(v); setErr(''); }} lang={lang} name="password"/></Field>
            {err && <div role="alert" style={{ padding: '10px 12px', background: '#FCEAEA', border: '1px solid #E8B6B6', color: '#8A1B1B', fontSize: 12.5, marginBottom: 12 }}>{t(err, lang)}</div>}
            <button type="submit" disabled={!login || !pwd} style={{ ...primaryBtn(), width: '100%', justifyContent: 'center', padding: '12px 16px', opacity: login && pwd ? 1 : .5 }}><Icon name="lock" size={15}/> {t('auth_submit', lang)}</button>
            <div style={{ marginTop: 14, display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', fontSize: 12.5 }}>
              <button type="button" onClick={() => { setView('forgot'); setErr(''); }} style={{ background: 'none', border: 'none', padding: 0, textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit', fontSize: 'inherit', color: '#161413' }}>{t('auth_forgot', lang)}</button>
              <span style={{ color: '#6B6557' }}>{t('auth_noAccountShort', lang)}</span>
            </div>
          </form>
        )}
        {view === 'forgot' && (
          <form onSubmit={forgot}>
            <div style={eyebrow}>{t('auth_forgot', lang)}</div>
            <h1 style={{ fontFamily: '"Crimson Pro", Georgia, serif', fontSize: 26, fontWeight: 500, margin: '4px 0 10px' }}>{t('auth_forgotTitle', lang)}</h1>
            <p style={{ fontSize: 12.5, color: '#3A352D', marginTop: 0 }}>{t('auth_forgotText', lang)}</p>
            <Field label={t('auth_email', lang)}><Input type="email" value={login} onChange={setLogin} placeholder="nom@exemple.gn"/></Field>
            <Field label={t('auth_channel', lang)}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {[['sms', 'auth_bySms'], ['email', 'auth_byEmail']].map(([k, l]) => (
                  <label key={k} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '9px 12px', border: '1px solid', borderColor: channel === k ? '#161413' : '#DCD3BD', background: channel === k ? '#FBF8F2' : '#fff', cursor: 'pointer', fontSize: 12.5 }}>
                    <input type="radio" name={`ch-${space}`} checked={channel === k} onChange={() => setChannel(k)} style={{ accentColor: '#CE1126' }}/>{t(l, lang)}
                  </label>
                ))}
              </div>
            </Field>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="submit" disabled={!isEmail(login)} style={{ ...primaryBtn(), opacity: isEmail(login) ? 1 : .5 }}>{t('auth_sendTemp', lang)}</button>
              <button type="button" style={ghostBtn()} onClick={() => setView('login')}>{t('auth_backLogin', lang)}</button>
            </div>
            <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #E5DDC9' }}>
              <div style={{ fontSize: 12, color: '#6B6557', marginBottom: 6 }}>{t('auth_forgotDntt', lang)}</div>
              <DnttContactBox lang={lang}/>
            </div>
          </form>
        )}
        {view === 'sent' && result && (
          <div>
            <div style={eyebrow}>{t('auth_forgot', lang)}</div>
            {result.ok ? (
              <>
                <h1 style={{ fontFamily: '"Crimson Pro", Georgia, serif', fontSize: 24, fontWeight: 500, margin: '4px 0 10px' }}>{t('auth_tempSent', lang)}</h1>
                <p style={{ fontSize: 12.5, color: '#3A352D', marginTop: 0 }}>{t(result.msg.channel === 'sms' ? 'auth_tempSentSms' : 'auth_tempSentEmail', lang)}</p>
                <SimulatedMessage msg={result.msg} lang={lang}/>
              </>
            ) : (
              <div style={{ padding: 12, background: '#FFF8E1', border: '1px solid #E8D896', fontSize: 12.5, margin: '8px 0', lineHeight: 1.55 }}>
                {t(result.reason === 'blocked' ? 'auth_resetBlocked' : result.reason === 'notSent' ? 'auth_resetNotSent' : 'auth_resetUnknown', lang)}
                <div style={{ marginTop: 10 }}><DnttContactBox lang={lang}/></div>
              </div>
            )}
            <button style={{ ...primaryBtn(), marginTop: 14 }} onClick={() => { setView('login'); setPwd(''); }}>{t('auth_backLogin', lang)}</button>
          </div>
        )}
      </section>

      <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <section style={{ ...paperCard(true), borderTop: '3px solid #FCD116' }}>
          <header style={cardHeader()}><h2 style={cardTitle()}>{t('auth_noAccountTitle', lang)}</h2></header>
          <p style={{ fontSize: 12.5, lineHeight: 1.6, margin: '0 0 10px' }}>{t('auth_noAccountText', lang)}</p>
          <ol style={{ fontSize: 12.5, lineHeight: 1.6, margin: '0 0 12px', paddingLeft: 18, color: '#3A352D' }}>
            <li>{t(kind === 'company' ? 'auth_step1Company' : 'auth_step1Individual', lang)}</li>
            <li>{t('auth_step2', lang)}</li>
            <li>{t('auth_step3', lang)}</li>
          </ol>
          <DnttContactBox lang={lang}/>
        </section>
        <section style={{ ...paperCard(), background: '#FBF8F2' }}>
          <div style={{ ...eyebrow, marginBottom: 6 }}>{t('auth_protoTitle', lang)}</div>
          <p style={{ fontSize: 11.5, color: '#6B6557', margin: '0 0 8px' }}>{t('auth_protoText', lang)}</p>
          {samples.map(({ tr, acc }) => {
            const pass = acc.mustChange && acc.tempPassword ? acc.tempPassword : acc.demoPassword;
            const note = acc.status === 'blocked' ? t('acc_blocked', lang) : acc.status === 'created' ? t('acc_created', lang) : acc.mustChange ? t('auth_protoTemp', lang) : acc.demoPassword ? '' : t('auth_protoOwn', lang);
            const usable = acc.status !== 'blocked' && acc.status !== 'created';
            return (
              <div key={tr.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderTop: '1px solid #E5DDC9', fontSize: 12 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600 }}>{tr.short}</div>
                  <div style={{ ...monoStyle, fontSize: 11, overflowWrap: 'anywhere' }}>{acc.login}{pass && usable ? ` / ${pass}` : ''}</div>
                  {note && <div style={{ fontSize: 10.5, color: '#73591F' }}>{note}</div>}
                </div>
                {usable && <button type="button" style={{ ...ghostBtn(), padding: '4px 10px', fontSize: 11 }} onClick={() => { setView('login'); setLogin(acc.login); setPwd(pass || ''); setErr(''); }}>{t('auth_fill', lang)}</button>}
              </div>
            );
          })}
        </section>
      </aside>
    </AuthShell>
  );
};

// ─── First sign-in: own password + contact details ─────────────────
const FirstLoginScreen = ({ tid, space, lang, setLang }) => {
  const s = useDut();
  const toast = useToast();
  const tr = sel.transporter(s, tid);
  const acc = sel.account(s, tid);
  const [p1, setP1] = React.useState('');
  const [p2, setP2] = React.useState('');
  const [email, setEmail] = React.useState(acc.login || tr.email || '');
  const [phone, setPhone] = React.useState(tr.phone || '');
  const [ok, setOk] = React.useState(false);
  const rules = pwdRules(p1, acc.tempPassword);
  const other = sel.accountByLogin(s, email);
  const emailTaken = other && other.tid !== tid;
  const valid = rules.every(r => r[1]) && p1 === p2 && isEmail(email) && !emailTaken && phone.replace(/\D/g, '').length >= 8 && ok;
  const first = !acc.activatedAt;
  const save = () => {
    dutActions.completeFirstLogin(tid, { password: p1, email, phone });
    toast(t('auth_toastActivated', lang));
  };
  return (
    <AuthShell space={space} lang={lang} setLang={setLang}>
      <section style={paperCard(true)}>
        <div style={eyebrow}>{tr.short}, {tr.id}</div>
        <h1 style={{ fontFamily: '"Crimson Pro", Georgia, serif', fontSize: 28, fontWeight: 500, margin: '4px 0 8px' }}>{t(first ? 'auth_firstTitle' : 'auth_newPwdTitle', lang)}</h1>
        <p style={{ fontSize: 12.5, color: '#3A352D', marginTop: 0, lineHeight: 1.55 }}>{t(first ? 'auth_firstText' : 'auth_newPwdText', lang)}</p>
        <Field label={t('auth_newPassword', lang)}><PasswordInput value={p1} onChange={setP1} lang={lang} autoFocus/></Field>
        <Field label={t('auth_confirmPassword', lang)}><PasswordInput value={p2} onChange={setP2} lang={lang}/></Field>
        <ul style={{ listStyle: 'none', padding: 0, margin: '-4px 0 12px', fontSize: 12 }}>
          {rules.map(([k, on]) => <li key={k} style={{ display: 'flex', gap: 6, alignItems: 'center', color: on ? '#1F4F2C' : '#6B6557' }}><Icon name={on ? 'check' : 'x'} size={12}/>{t(k, lang)}</li>)}
          <li style={{ display: 'flex', gap: 6, alignItems: 'center', color: p2 && p1 === p2 ? '#1F4F2C' : '#6B6557' }}><Icon name={p2 && p1 === p2 ? 'check' : 'x'} size={12}/>{t('auth_ruleSame', lang)}</li>
        </ul>
        <div style={{ padding: 14, background: '#FBF8F2', border: '1px solid #E5DDC9', marginBottom: 12 }}>
          <div style={{ ...eyebrow, marginBottom: 8 }}>{t('auth_contactTitle', lang)}</div>
          <FieldRow>
            <Field label={t('auth_emailLogin', lang)}><Input type="email" value={email} onChange={setEmail}/></Field>
            <Field label={t('auth_phoneSms', lang)}><Input value={phone} onChange={setPhone}/></Field>
          </FieldRow>
          {email && !isEmail(email) && <div style={{ fontSize: 12, color: '#8A1B1B', marginTop: -6 }}>{t('ed_errEmail', lang)}</div>}
          {emailTaken && <div style={{ fontSize: 12, color: '#8A1B1B', marginTop: -6 }}>{t('ed_errEmailTaken', lang)}</div>}
          <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12.5, cursor: 'pointer' }}>
            <input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} style={{ marginTop: 3, accentColor: '#CE1126' }}/>
            <span>{t('auth_confirmContact', lang)}</span>
          </label>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <button style={ghostBtn()} onClick={() => dutActions.logout(space)}><Icon name="logout" size={13}/> {t('auth_cancelLogout', lang)}</button>
          <button disabled={!valid} onClick={save} style={{ ...primaryBtn(), opacity: valid ? 1 : .5 }}><Icon name="check" size={14}/> {t('auth_saveEnter', lang)}</button>
        </div>
      </section>
      <aside style={{ ...paperCard(true), borderTop: '3px solid #009460' }}>
        <header style={cardHeader()}><h2 style={cardTitle()}>{t('auth_accountBy', lang)}</h2></header>
        <SummaryRow label={t('acc_login', lang)} value={acc.login} mono/>
        <SummaryRow label={t('acc_createdAt', lang)} value={`${fmtDT(acc.createdAt)}, ${acc.createdBy || 'DNTT'}`}/>
        {acc.sentAt && <SummaryRow label={t('acc_sentAt', lang)} value={`${fmtDT(acc.sentAt)} (${acc.channel === 'sms' ? 'SMS' : 'e-mail'})`}/>}
        <p style={{ fontSize: 12, color: '#6B6557', lineHeight: 1.55, marginBottom: 0 }}>{t('auth_firstAside', lang)}</p>
      </aside>
    </AuthShell>
  );
};

// ─── Account status pill ───────────────────────────────────────────
const AccountStatus = ({ account, lang }) => {
  const st = account ? account.status : 'none';
  const m = {
    none: ['#fff', '#6B6557', 'acc_none'],
    created: ['#F0E9D6', '#3A352D', 'acc_created'],
    pending: ['#FFF6D6', '#73591F', 'acc_pending'],
    active: ['#E8F2EA', '#1F4F2C', 'acc_active'],
    blocked: ['#FCEAEA', '#8A1B1B', 'acc_blocked'],
  }[st];
  return <span style={{ background: m[0], color: m[1], border: st === 'none' ? '1px solid #DCD3BD' : 'none', padding: '3px 8px', fontSize: 10.5, fontWeight: 600, whiteSpace: 'nowrap' }}>{t(m[2], lang)}</span>;
};

// ─── Officer: account card on the transporter file ─────────────────
const AccountCard = ({ tid, lang }) => {
  const s = useDut();
  const toast = useToast();
  const tr = sel.transporter(s, tid);
  const acc = sel.account(s, tid);
  const msgs = sel.messagesOf(s, tid);
  const [channel, setChannel] = React.useState(acc ? acc.channel : 'sms');
  const [show, setShow] = React.useState(null);
  const [block, setBlock] = React.useState(false);
  if (!tr) return null;
  const send = () => {
    const m = acc ? dutActions.sendCredentials(tid, channel) : dutActions.createAccount(tid, { channel, send: true });
    if (m) { setShow(m); toast(t(channel === 'sms' ? 'acc_toastSentSms' : 'acc_toastSentEmail', lang)); }
  };
  const openLogin = () => { dutActions.openLogin(spaceOf(tr), acc.login); focusArtboard(artboardOf(spaceOf(tr))); };
  const noEmail = !isEmail(tr.email);
  return (
    <section style={paperCard(true)}>
      <header style={cardHeader()}><h2 style={cardTitle()}>{t('acc_title', lang)}</h2><AccountStatus account={acc} lang={lang}/></header>
      {acc ? (
        <>
          <SummaryRow label={t('acc_login', lang)} value={acc.login || '-'} mono/>
          <SummaryRow label={t('acc_createdAt', lang)} value={`${fmtDT(acc.createdAt)}, ${acc.createdBy || 'DNTT'}`}/>
          <SummaryRow label={t('acc_sentAt', lang)} value={acc.sentAt ? `${fmtDT(acc.sentAt)} (${acc.channel === 'sms' ? `SMS ${tr.phone}` : `e-mail ${acc.login}`})` : t('acc_notSent', lang)}/>
          <SummaryRow label={t('acc_firstLogin', lang)} value={acc.activatedAt ? fmtDT(acc.activatedAt) : t('acc_waiting', lang)}/>
          <SummaryRow label={t('acc_lastLogin', lang)} value={acc.lastLoginAt ? fmtDT(acc.lastLoginAt) : '-'}/>
          {acc.mustChange && acc.status !== 'created' && <SummaryRow label={t('acc_tempPwd', lang)} value={t('acc_tempPending', lang)}/>}
        </>
      ) : <p style={{ fontSize: 12.5, color: '#6B6557', marginTop: 0 }}>{t('acc_noneText', lang)}</p>}
      {noEmail && <div style={{ fontSize: 12, color: '#8A1B1B', marginTop: 6 }}>{t('acc_needEmail', lang)}</div>}
      {(!acc || acc.status !== 'blocked') && (
        <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #E5DDC9' }}>
          <div style={{ ...eyebrow, fontSize: 9.5, marginBottom: 6 }}>{t('acc_channel', lang)}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            {[['sms', `SMS, ${tr.phone}`], ['email', `E-mail, ${tr.email || '-'}`]].map(([k, l]) => (
              <label key={k} style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, padding: '6px 10px', border: '1px solid', borderColor: channel === k ? '#161413' : '#DCD3BD', background: channel === k ? '#FBF8F2' : '#fff', cursor: 'pointer' }}>
                <input type="radio" name={`acc-ch-${tid}`} checked={channel === k} onChange={() => setChannel(k)} style={{ accentColor: '#CE1126' }}/>{l}
              </label>
            ))}
          </div>
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {(!acc || acc.status !== 'blocked') && <button style={{ ...primaryBtn(), opacity: noEmail ? .5 : 1 }} disabled={noEmail} onClick={send}><Icon name={channel === 'sms' ? 'phone' : 'email'} size={13}/> {t(!acc ? 'acc_create' : acc.sentAt ? 'acc_resend' : 'acc_send', lang)}</button>}
        {acc && acc.status !== 'blocked' && <button style={{ ...ghostBtn(), color: '#8A1B1B', borderColor: '#E8B6B6' }} onClick={() => setBlock(true)}>{t('acc_block', lang)}</button>}
        {acc && acc.status === 'blocked' && <button style={primaryBtn()} onClick={() => { dutActions.setAccountBlocked(tid, false); toast(t('acc_toastUnblocked', lang)); }}>{t('acc_unblock', lang)}</button>}
        {msgs[0] && <button style={ghostBtn()} onClick={() => setShow(msgs[0])}><Icon name="eye" size={13}/> {t('acc_lastMsg', lang)}</button>}
        {acc && acc.status !== 'blocked' && acc.status !== 'created' && <button style={ghostBtn()} onClick={openLogin} title={t('acc_openLoginHint', lang)}><Icon name="lock" size={13}/> {t('acc_openLogin', lang)}</button>}
      </div>
      {msgs.length > 0 && (
        <div style={{ marginTop: 12, fontSize: 11.5, color: '#6B6557' }}>
          <div style={{ ...eyebrow, fontSize: 9.5, marginBottom: 4 }}>{t('acc_msgHistory', lang)}</div>
          {msgs.slice(0, 4).map(m => (
            <button key={m.id} onClick={() => setShow(m)} style={{ display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', borderTop: '1px solid #F0E9D6', padding: '5px 0', cursor: 'pointer', fontFamily: 'inherit', fontSize: 11.5, color: '#3A352D' }}>
              {fmtDT(m.at)}, {m.channel === 'sms' ? 'SMS' : 'e-mail'} {m.to}, {t(m.kind === 'reset' ? 'acc_kindReset' : m.kind === 'resend' ? 'acc_kindResend' : 'acc_kindCreate', lang)}
            </button>
          ))}
        </div>
      )}
      {show && (
        <DutModal title={t('acc_msgTitle', lang)} onClose={() => setShow(null)} width={520} footer={<>
          {acc && acc.status !== 'blocked' && acc.status !== 'created' && <button style={ghostBtn()} onClick={() => { setShow(null); openLogin(); }}><Icon name="lock" size={13}/> {t('acc_openLogin', lang)}</button>}
          <button style={primaryBtn()} onClick={() => setShow(null)}>{t('ed_close', lang)}</button>
        </>}>
          <SimulatedMessage msg={show} lang={lang}/>
        </DutModal>
      )}
      {block && (
        <DutModal title={`${t('acc_block', lang)} : ${tr.short}`} onClose={() => setBlock(false)} footer={<>
          <button style={ghostBtn()} onClick={() => setBlock(false)}>{t('ed_cancel', lang)}</button>
          <button style={{ ...primaryBtn(), background: '#CE1126', borderColor: '#CE1126', color: '#fff' }} onClick={() => { dutActions.setAccountBlocked(tid, true); setBlock(false); toast(t('acc_toastBlocked', lang), 'info'); }}>{t('acc_blockConfirm', lang)}</button>
        </>}>
          <p style={{ fontSize: 13, marginTop: 0 }}>{t('acc_blockText', lang)}</p>
        </DutModal>
      )}
    </section>
  );
};

// ─── Transporter: sign-in details in "Profil" ──────────────────────
const LoginInfoCard = ({ transporterId, lang }) => {
  const s = useDut();
  const toast = useToast();
  const tr = sel.transporter(s, transporterId);
  const acc = sel.account(s, transporterId);
  const [pwd, setPwd] = React.useState(false);
  const [a, setA] = React.useState(''); const [b, setB] = React.useState(''); const [c, setC] = React.useState('');
  const [err, setErr] = React.useState('');
  if (!acc) return null;
  const rules = pwdRules(b, '');
  const ok = a && rules.slice(0, 2).every(r => r[1]) && b === c;
  return (
    <section style={paperCard(true)}>
      <header style={cardHeader()}><h2 style={cardTitle()}>{t('auth_loginCard', lang)}</h2><AccountStatus account={acc} lang={lang}/></header>
      <SummaryRow label={t('acc_login', lang)} value={acc.login} mono/>
      <SummaryRow label={t('acc_lastLogin', lang)} value={acc.lastLoginAt ? fmtDT(acc.lastLoginAt) : '-'}/>
      <SummaryRow label={t('auth_pwdChanged', lang)} value={acc.passwordChangedAt ? fmtDT(acc.passwordChangedAt) : acc.activatedAt ? fmtDT(acc.activatedAt) : '-'}/>
      <p style={{ fontSize: 11.5, color: '#6B6557' }}>{t('auth_loginCardText', lang)}</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button style={ghostBtn()} onClick={() => { setA(''); setB(''); setC(''); setErr(''); setPwd(true); }}><Icon name="lock" size={13}/> {t('auth_changePwd', lang)}</button>
        <button style={ghostBtn()} onClick={() => dutActions.logout(spaceOf(tr))}><Icon name="logout" size={13}/> {t('auth_logout', lang)}</button>
      </div>
      {pwd && (
        <DutModal title={t('auth_changePwd', lang)} onClose={() => setPwd(false)} footer={<>
          <button style={ghostBtn()} onClick={() => setPwd(false)}>{t('ed_cancel', lang)}</button>
          <button style={{ ...primaryBtn(), opacity: ok ? 1 : .5 }} disabled={!ok} onClick={() => { if (dutActions.changePassword(transporterId, a, b)) { setPwd(false); toast(t('auth_toastPwd', lang)); } else setErr(t('auth_errCurrent', lang)); }}>{t('ed_save', lang)}</button>
        </>}>
          <Field label={t('auth_currentPassword', lang)}><PasswordInput value={a} onChange={v => { setA(v); setErr(''); }} lang={lang}/></Field>
          <Field label={t('auth_newPassword', lang)}><PasswordInput value={b} onChange={setB} lang={lang}/></Field>
          <Field label={t('auth_confirmPassword', lang)}><PasswordInput value={c} onChange={setC} lang={lang}/></Field>
          <ul style={{ listStyle: 'none', padding: 0, margin: '-4px 0 0', fontSize: 12 }}>
            {rules.slice(0, 2).map(([k, on]) => <li key={k} style={{ display: 'flex', gap: 6, alignItems: 'center', color: on ? '#1F4F2C' : '#6B6557' }}><Icon name={on ? 'check' : 'x'} size={12}/>{t(k, lang)}</li>)}
          </ul>
          {err && <div style={{ fontSize: 12, color: '#8A1B1B', marginTop: 8 }}>{err}</div>}
        </DutModal>
      )}
    </section>
  );
};

// Small "Se déconnecter" button for the top bars of the transporter spaces.
const LogoutButton = ({ space, lang }) => (
  <button onClick={() => dutActions.logout(space)} title={t('auth_logout', lang)} aria-label={t('auth_logout', lang)}
    style={{ background: 'transparent', border: 'none', color: '#161413', cursor: 'pointer', padding: 6, display: 'flex' }}><Icon name="logout" size={18}/></button>
);

Object.assign(window, {
  spaceOf, artboardOf, TransporterGate, LoginScreen, FirstLoginScreen, SimulatedMessage, AccountStatus, AccountCard, LoginInfoCard, LogoutButton, PasswordInput,
});
