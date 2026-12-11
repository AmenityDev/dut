// Detail views and edit forms for the business records: transporters
// (company and individual), vehicles, drivers and DUTs not paid yet.
// Rights: the DNTT agent can change everything; the transporter can change
// his fleet, his drivers and his contact details. Every change goes through
// dutActions, so it is saved in the shared store and visible in every space.

const VEHICLE_TYPES = ['Semi-remorque', 'Benne', 'Plateau', 'Camion-citerne', 'Citerne carburant', 'Frigorifique', 'Pick-up', 'Camionnette'];
const LICENSE_CATS = ['B', 'C', 'CE', 'D'];
const digitsOf = (p) => String(p || '').replace(/\D/g, '');
const linkBtn = { background: 'none', border: 'none', padding: 0, textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit', fontSize: 'inherit', color: '#161413' };
const errText = (k, lang) => <div style={{ fontSize: 12, color: '#8A1B1B', marginTop: -8, marginBottom: 10 }}>{t(k, lang)}</div>;

// ─── Transporter form (registration by the DNTT, edit) ─────────────
const emptyTransporter = (kind = 'company') => ({
  kind, short: '', contact: '', doc: '', nif: '', phone: '+224 6', email: '', city: 'Conakry', address: '',
  cardValidUntil: toDateInput(demoNow() + 365 * DAY), payProvider: '', payNumber: '', payMandate: false, payAutoPay: false,
  channel: 'sms', sendNow: true,
});
const transporterToForm = (tr) => ({
  ...emptyTransporter(tr.kind), ...tr,
  cardValidUntil: tr.cardValidUntil ? toDateInput(tr.cardValidUntil) : '',
  payProvider: tr.payAccount ? tr.payAccount.provider : '', payNumber: tr.payAccount ? tr.payAccount.number : '',
  payMandate: !!(tr.payAccount && tr.payAccount.mandate), payAutoPay: !!(tr.payAccount && tr.payAccount.autoPay),
});
const transporterErrors = (s, f, selfId, role = 'officer') => {
  const e = {};
  if (role === 'officer' && !f.short.trim()) e.short = 'ed_errRequired';
  if (role === 'officer' && !f.doc.trim()) e.doc = 'ed_errRequired';
  if (digitsOf(f.phone).length < 8) e.phone = 'ed_errPhone';
  if (!isEmail(f.email)) e.email = 'ed_errEmail';
  else {
    const l = f.email.trim().toLowerCase();
    const taken = s.transporters.some(x => x.id !== selfId && (x.email || '').toLowerCase() === l) || (sel.accountByLogin(s, l) && sel.accountByLogin(s, l).tid !== selfId);
    if (taken) e.email = 'ed_errEmailTaken';
  }
  if (role === 'officer' && !fromDateInput(f.cardValidUntil)) e.cardValidUntil = 'ed_errDate';
  if (role === 'officer' && f.payProvider && digitsOf(f.payNumber).length < 8) e.payNumber = 'ed_errPhone';
  return e;
};
const formPayAccount = (f, holder) => (f.payProvider ? { provider: f.payProvider, number: f.payNumber.trim(), holder, mandate: !!f.payMandate, autoPay: !!(f.payMandate && f.payAutoPay) } : null);

const TransporterForm = ({ f, set, errors, lang, mode = 'create', role = 'officer' }) => {
  const company = f.kind === 'company';
  const officer = role === 'officer';
  const E = (k) => errors[k] ? errText(errors[k], lang) : null;
  return (
    <>
      {officer && mode === 'create' && (
        <Field label={t('ed_kind', lang)}><Select value={f.kind} onChange={v => set('kind', v)} options={[{ value: 'company', label: t('ed_kindCompany', lang) }, { value: 'individual', label: t('ed_kindIndividual', lang) }]}/></Field>
      )}
      {officer && (
        <>
          <FieldRow>
            <Field label={t(company ? 'ed_companyName' : 'ed_fullName', lang)}><Input value={f.short} onChange={v => set('short', v)}/></Field>
            <Field label={t(company ? 'ed_rccm' : 'ed_cni', lang)}><Input value={f.doc} onChange={v => set('doc', v)}/></Field>
          </FieldRow>
          {(errors.short || errors.doc) && errText('ed_errRequired', lang)}
          {company && <FieldRow><Field label={t('ed_nif', lang)}><Input value={f.nif} onChange={v => set('nif', v)}/></Field><Field label={t('ed_contact', lang)}><Input value={f.contact} onChange={v => set('contact', v)}/></Field></FieldRow>}
        </>
      )}
      {!officer && company && <Field label={t('ed_contact', lang)}><Input value={f.contact} onChange={v => set('contact', v)}/></Field>}
      <FieldRow>
        <Field label={t('ed_phone', lang)}><Input value={f.phone} onChange={v => set('phone', v)}/></Field>
        <Field label={t('ed_email', lang)}><Input type="email" value={f.email} onChange={v => set('email', v)} placeholder="nom@exemple.gn"/></Field>
      </FieldRow>
      {E('phone')}{E('email')}
      {mode === 'edit' && <div style={{ fontSize: 11.5, color: '#6B6557', marginTop: -6, marginBottom: 12 }}>{t('ed_emailIsLogin', lang)}</div>}
      <FieldRow>
        {officer && <Field label={t('ed_city', lang)}><Select value={f.city} onChange={v => set('city', v)} options={DUT_CITIES}/></Field>}
        <Field label={t('ed_address', lang)}><Input value={f.address} onChange={v => set('address', v)}/></Field>
      </FieldRow>
      {officer && (
        <>
          <Field label={t('ed_cardValid', lang)}><Input type="date" value={f.cardValidUntil} onChange={v => set('cardValidUntil', v)}/></Field>
          {E('cardValidUntil')}
          <div style={{ padding: 12, background: '#FBF8F2', border: '1px solid #E5DDC9', marginBottom: 14 }}>
            <div style={{ ...eyebrow, marginBottom: 8 }}>{t('ed_payTitle', lang)}</div>
            <FieldRow>
              <Field label={t('ed_payProvider', lang)}><Select value={f.payProvider} onChange={v => set('payProvider', v)} options={[{ value: '', label: t('ed_payNone', lang) }, { value: 'orange', label: 'Orange Money' }, { value: 'mtn', label: 'MTN MoMo' }]}/></Field>
              {f.payProvider && <Field label={t('ed_payNumber', lang)}><Input value={f.payNumber} onChange={v => set('payNumber', v)} placeholder={f.phone}/></Field>}
            </FieldRow>
            {E('payNumber')}
            {f.payProvider && (
              <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12.5, cursor: 'pointer' }}>
                <input type="checkbox" checked={!!f.payMandate} onChange={e => set('payMandate', e.target.checked)} style={{ marginTop: 3, accentColor: '#CE1126' }}/>
                <span><b>{t('ed_payMandate', lang)}</b><span style={{ display: 'block', fontSize: 11.5, color: '#6B6557' }}>{t('ed_payMandateHint', lang)}</span></span>
              </label>
            )}
          </div>
        </>
      )}
      {officer && mode === 'create' && (
        <div style={{ padding: 12, background: '#fff', border: '1px solid #DCD3BD' }}>
          <div style={{ ...eyebrow, marginBottom: 6 }}>{t('ed_accessTitle', lang)}</div>
          <p style={{ fontSize: 12, color: '#3A352D', margin: '0 0 8px' }}>{t('ed_accessText', lang)}</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            {[['sms', 'auth_bySms'], ['email', 'auth_byEmail']].map(([k, l]) => (
              <label key={k} style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12.5, padding: '7px 10px', border: '1px solid', borderColor: f.channel === k ? '#161413' : '#DCD3BD', background: f.channel === k ? '#FBF8F2' : '#fff', cursor: 'pointer' }}>
                <input type="radio" name="reg-channel" checked={f.channel === k} onChange={() => set('channel', k)} style={{ accentColor: '#CE1126' }}/>{t(l, lang)}
              </label>
            ))}
          </div>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12.5, cursor: 'pointer' }}>
            <input type="checkbox" checked={!!f.sendNow} onChange={e => set('sendNow', e.target.checked)} style={{ accentColor: '#CE1126' }}/>{t('ed_sendNow', lang)}
          </label>
        </div>
      )}
    </>
  );
};

// Registration by the DNTT agent, then the account and the simulated message.
// context 'wizard': used inside the DUT issue wizard (continue with the DUT).
const RegisterTransporterModal = ({ lang, onClose, go, kind = 'company', context = 'registry', onDone }) => {
  const s = useDut();
  const toast = useToast();
  const [f, setF] = React.useState(emptyTransporter(kind));
  const [tried, setTried] = React.useState(false);
  const [done, setDone] = React.useState(null);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const errors = transporterErrors(s, f, null);
  const ok = Object.keys(errors).length === 0;
  const save = () => {
    setTried(true);
    if (!ok) return;
    const id = (f.kind === 'company' ? 'TRP-' : 'IND-') + String(Math.floor(10000 + Math.random() * 89999));
    const name = f.kind === 'company' ? f.short.trim().toUpperCase() : f.short.trim();
    dutActions.addTransporter({
      id, kind: f.kind, name, short: f.short.trim(), contact: (f.contact || f.short).trim(), doc: f.doc.trim(), nif: f.nif.trim(), city: f.city,
      address: (f.address || f.city).trim(), phone: f.phone.trim(), email: f.email.trim(), since: new Date(demoNow()).getFullYear(),
      cardValidUntil: fromDateInput(f.cardValidUntil), payAccount: formPayAccount(f, f.short.trim()),
    });
    const msg = dutActions.createAccount(id, { channel: f.channel, send: f.sendNow });
    toast(`${f.short.trim()} ${t('ed_registered', lang)} (${id})`);
    setDone({ id, msg, kind: f.kind, email: f.email.trim() });
  };
  if (done) {
    const space = done.kind === 'individual' ? 'individual' : 'company';
    return (
      <DutModal title={t('ed_registeredTitle', lang)} onClose={() => (context === 'wizard' ? onDone(done.id) : onClose())} width={600} footer={<>
        {done.msg && <button style={ghostBtn()} onClick={() => { dutActions.openLogin(space, done.email); focusArtboard(artboardOf(space)); }}><Icon name="lock" size={13}/> {t('acc_openLogin', lang)}</button>}
        {context === 'wizard'
          ? <button style={primaryBtn()} onClick={() => onDone(done.id)}>{t('ed_continueDut', lang)} →</button>
          : <>
              <button style={ghostBtn()} onClick={() => { onClose(); go('transporter', done.id); }}>{t('ed_openFile', lang)}</button>
              <button style={primaryBtn()} onClick={() => { onClose(); go('issue', null, { transporterId: done.id }); }}><Icon name="plus" size={14}/> {t('ed_issueDut', lang)}</button>
            </>}
      </>}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: 12, background: '#E8F2EA', border: '1px solid #B9D6BF', marginBottom: 14 }}>
          <Icon name="check" size={18} style={{ color: '#1F4F2C', flexShrink: 0, marginTop: 1 }}/>
          <div style={{ fontSize: 12.5, lineHeight: 1.55 }}>
            <b>{t('ed_registeredOk', lang)} ({done.id})</b>
            <div>{done.msg ? t('ed_accountSent', lang) : t('ed_accountNotSent', lang)}</div>
          </div>
        </div>
        {done.msg && <SimulatedMessage msg={done.msg} lang={lang}/>}
      </DutModal>
    );
  }
  return (
    <DutModal title={t('ed_newTransporter', lang)} onClose={onClose} width={640} footer={<>
      <button style={ghostBtn()} onClick={onClose}>{t('ed_cancel', lang)}</button>
      <button style={{ ...primaryBtn(), opacity: !tried || ok ? 1 : .5 }} onClick={save}><Icon name="check" size={14}/> {t('ed_register', lang)}</button>
    </>}>
      <TransporterForm f={f} set={set} errors={tried ? errors : {}} lang={lang} mode="create"/>
    </DutModal>
  );
};

// Edit a transporter: everything for the DNTT agent, contact details for the transporter.
const EditTransporterModal = ({ tid, onClose, lang, role = 'officer' }) => {
  const s = useDut();
  const toast = useToast();
  const tr = sel.transporter(s, tid);
  const [f, setF] = React.useState(() => transporterToForm(tr));
  const [tried, setTried] = React.useState(false);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const errors = transporterErrors(s, f, tid, role);
  const ok = Object.keys(errors).length === 0;
  const save = () => {
    setTried(true);
    if (!ok) return;
    const patch = role === 'officer'
      ? { short: f.short.trim(), name: tr.kind === 'company' ? (f.short.trim() === tr.short ? tr.name : f.short.trim().toUpperCase()) : f.short.trim(), contact: (f.contact || f.short).trim(), doc: f.doc.trim(), nif: (f.nif || '').trim(),
          phone: f.phone.trim(), email: f.email.trim(), city: f.city, address: f.address.trim(), cardValidUntil: fromDateInput(f.cardValidUntil), payAccount: formPayAccount(f, (tr.payAccount && tr.payAccount.holder) || f.short.trim()) }
      : { contact: (f.contact || tr.contact).trim(), phone: f.phone.trim(), email: f.email.trim(), address: f.address.trim() };
    dutActions.updateTransporter(tid, patch);
    toast(t('ed_saved', lang));
    onClose();
  };
  return (
    <DutModal title={`${t('ed_editTransporter', lang)} : ${tr.short}`} onClose={onClose} width={640} footer={<>
      <button style={ghostBtn()} onClick={onClose}>{t('ed_cancel', lang)}</button>
      <button style={{ ...primaryBtn(), opacity: !tried || ok ? 1 : .5 }} onClick={save}><Icon name="check" size={14}/> {t('ed_save', lang)}</button>
    </>}>
      {role !== 'officer' && <p style={{ fontSize: 12, color: '#6B6557', marginTop: 0 }}>{t('ed_selfEditNote', lang)}</p>}
      <TransporterForm f={f} set={set} errors={tried ? errors : {}} lang={lang} mode="edit" role={role}/>
    </DutModal>
  );
};

// ─── Vehicle: detail and edit ──────────────────────────────────────
const VehicleModal = ({ plate, onClose, lang, role = 'officer', startEdit = false, go }) => {
  const s = useDut();
  const toast = useToast();
  const v = sel.vehicle(s, plate);
  const [edit, setEdit] = React.useState(startEdit);
  const [f, setF] = React.useState(() => v ? { ...v, newDriver: '', newDriverPhone: '+224 6' } : null);
  if (!v) return null;
  const tr = sel.transporter(s, v.transporterId) || {};
  const drivers = sel.driversOf(s, v.transporterId);
  const bills = s.bills.filter(b => b.vehicle === v.plate).sort((a, b) => b.issuedAt - a.issuedAt);
  const set = (k, val) => setF(x => ({ ...x, [k]: val }));
  const plateTaken = f.plate.trim().toUpperCase() !== v.plate && !!sel.vehicle(s, f.plate.trim().toUpperCase());
  const newDrv = f.driverId === '__new';
  const ok = f.plate.trim().length >= 6 && !plateTaken && f.brand.trim() && +f.capacity > 0 && +f.year > 1950 && (!newDrv || f.newDriver.trim());
  const save = () => {
    const patch = { type: f.type, brand: f.brand.trim(), year: +f.year, capacity: +f.capacity, status: f.status };
    if (role === 'officer') patch.plate = f.plate.trim().toUpperCase();
    if (newDrv) { patch.driver = f.newDriver.trim(); patch.driverPhone = f.newDriverPhone.trim(); }
    else if (f.driverId && f.driverId !== v.driverId) patch.driverId = f.driverId;
    dutActions.updateVehicle(v.plate, patch);
    toast(`${patch.plate || v.plate} : ${t('ed_saved', lang)}`);
    onClose();
  };
  const driverOpts = [...drivers.map(d => ({ value: d.id, label: `${d.name}, ${d.phone}${d.status !== 'active' ? ` (${t('drv_inactive', lang)})` : ''}` })), { value: '__new', label: t('veh_newDriver', lang) }];
  if (!v.driverId) driverOpts.unshift({ value: '', label: v.driver || '-' });
  return (
    <DutModal title={`${t('veh_title', lang)} ${v.plate}`} onClose={onClose} width={600} footer={edit ? <>
      <button style={ghostBtn()} onClick={() => (startEdit ? onClose() : setEdit(false))}>{t('ed_cancel', lang)}</button>
      <button style={{ ...primaryBtn(), opacity: ok ? 1 : .5 }} disabled={!ok} onClick={save}><Icon name="check" size={14}/> {t('ed_save', lang)}</button>
    </> : <>
      <button style={ghostBtn()} onClick={onClose}>{t('ed_close', lang)}</button>
      <button style={primaryBtn()} onClick={() => { setF({ ...v, newDriver: '', newDriverPhone: '+224 6' }); setEdit(true); }}><Icon name="edit" size={14}/> {t('ed_edit', lang)}</button>
    </>}>
      {!edit && (
        <>
          <SummaryRow label={t('veh_plate', lang)} value={v.plate} mono/>
          <SummaryRow label={t('veh_owner', lang)} value={go ? <button style={linkBtn} onClick={() => { onClose(); go('transporter', tr.id); }}>{tr.short}</button> : tr.short}/>
          <SummaryRow label={t('veh_type', lang)} value={v.type}/>
          <SummaryRow label={t('veh_brand', lang)} value={`${v.brand}, ${v.year}`}/>
          <SummaryRow label={t('veh_capacity', lang)} value={`${String(v.capacity).replace('.', ',')} t`}/>
          <SummaryRow label={t('veh_driver', lang)} value={`${v.driver}, ${v.driverPhone}`}/>
          <SummaryRow label={t('veh_status', lang)} value={t(v.status === 'active' ? 'veh_active' : 'veh_maintenance', lang)}/>
          <SummaryRow label={t('veh_duts', lang)} value={bills.length ? `${bills.length}, ${t('veh_last', lang)} ${bills[0].id} (${fmtD(bills[0].issuedAt)})` : '0'}/>
        </>
      )}
      {edit && (
        <>
          <FieldRow>
            <Field label={t('veh_plate', lang)}>{role === 'officer' ? <Input value={f.plate} onChange={val => set('plate', val.toUpperCase())}/> : <div style={{ ...monoStyle, padding: '9px 0', fontWeight: 700 }}>{v.plate}</div>}</Field>
            <Field label={t('veh_type', lang)}><Select value={f.type} onChange={val => set('type', val)} options={VEHICLE_TYPES.includes(f.type) ? VEHICLE_TYPES : [f.type, ...VEHICLE_TYPES]}/></Field>
          </FieldRow>
          {plateTaken && errText('veh_errPlate', lang)}
          {role === 'officer' && f.plate.trim().toUpperCase() !== v.plate && bills.length > 0 && <div style={{ fontSize: 11.5, color: '#73591F', marginTop: -6, marginBottom: 10 }}>{t('veh_plateNote', lang)}</div>}
          {role !== 'officer' && <div style={{ fontSize: 11.5, color: '#6B6557', marginTop: -6, marginBottom: 10 }}>{t('veh_plateDntt', lang)}</div>}
          <FieldRow>
            <Field label={t('veh_brand', lang)}><Input value={f.brand} onChange={val => set('brand', val)}/></Field>
            <Field label={t('veh_year', lang)}><Input type="number" value={f.year} onChange={val => set('year', val)}/></Field>
            <Field label={t('veh_capacity', lang)}><Input type="number" value={f.capacity} onChange={val => set('capacity', val)}/></Field>
          </FieldRow>
          <FieldRow>
            <Field label={t('veh_driver', lang)}><Select value={f.driverId || ''} onChange={val => set('driverId', val)} options={driverOpts}/></Field>
            <Field label={t('veh_status', lang)}><Select value={f.status} onChange={val => set('status', val)} options={[{ value: 'active', label: t('veh_active', lang) }, { value: 'maintenance', label: t('veh_maintenance', lang) }]}/></Field>
          </FieldRow>
          {newDrv && <FieldRow><Field label={t('drv_name', lang)}><Input value={f.newDriver} onChange={val => set('newDriver', val)}/></Field><Field label={t('drv_phone', lang)}><Input value={f.newDriverPhone} onChange={val => set('newDriverPhone', val)}/></Field></FieldRow>}
          <div style={{ fontSize: 11.5, color: '#6B6557' }}>{t('veh_editNote', lang)}</div>
        </>
      )}
    </DutModal>
  );
};

// ─── Driver: detail, create and edit ───────────────────────────────
const DriverModal = ({ id, transporterId, onClose, lang }) => {
  const s = useDut();
  const toast = useToast();
  const d = id ? sel.driver(s, id) : null;
  const [f, setF] = React.useState(() => d ? { ...d } : { name: '', phone: '+224 6', license: '', licenseCat: 'C', status: 'active' });
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const tid = d ? d.transporterId : transporterId;
  const vehicles = d ? s.vehicles.filter(v => v.driverId === d.id) : [];
  const ok = f.name.trim().length >= 2 && digitsOf(f.phone).length >= 8;
  const save = () => {
    const patch = { name: f.name.trim(), phone: f.phone.trim(), license: (f.license || '').trim(), licenseCat: f.licenseCat, status: f.status };
    if (d) dutActions.updateDriver(d.id, patch); else dutActions.addDriver({ ...patch, transporterId: tid });
    toast(`${patch.name} : ${t(d ? 'ed_saved' : 'drv_added', lang)}`);
    onClose();
  };
  return (
    <DutModal title={d ? `${t('drv_title', lang)} : ${d.name}` : t('drv_add', lang)} onClose={onClose} width={540} footer={<>
      <button style={ghostBtn()} onClick={onClose}>{t('ed_cancel', lang)}</button>
      <button style={{ ...primaryBtn(), opacity: ok ? 1 : .5 }} disabled={!ok} onClick={save}><Icon name="check" size={14}/> {t('ed_save', lang)}</button>
    </>}>
      <FieldRow><Field label={t('drv_name', lang)}><Input value={f.name} onChange={v => set('name', v)}/></Field><Field label={t('drv_phone', lang)}><Input value={f.phone} onChange={v => set('phone', v)}/></Field></FieldRow>
      <FieldRow>
        <Field label={t('drv_license', lang)}><Input value={f.license} onChange={v => set('license', v)} placeholder="GN-PC-000000"/></Field>
        <Field label={t('drv_cat', lang)}><Select value={f.licenseCat} onChange={v => set('licenseCat', v)} options={LICENSE_CATS}/></Field>
        <Field label={t('veh_status', lang)}><Select value={f.status} onChange={v => set('status', v)} options={[{ value: 'active', label: t('drv_active', lang) }, { value: 'inactive', label: t('drv_inactive', lang) }]}/></Field>
      </FieldRow>
      {d && <SummaryRow label={t('drv_vehicles', lang)} value={vehicles.length ? vehicles.map(v => v.plate).join(', ') : '-'}/>}
      <div style={{ fontSize: 11.5, color: '#6B6557', marginTop: 6 }}>{t('drv_note', lang)}</div>
    </DutModal>
  );
};

// List of drivers with add and edit (fleet page, transporter file).
const DriversSection = ({ transporterId, lang }) => {
  const s = useDut();
  const [open, setOpen] = React.useState(null); // driver id, 'new' or null
  const list = sel.driversOf(s, transporterId);
  return (
    <section style={{ ...paperCard(), marginTop: 22 }}>
      <header style={cardHeader()}><h2 style={cardTitle()}>{t('drv_list', lang)} ({list.length})</h2><button style={ghostBtn()} onClick={() => setOpen('new')}><Icon name="plus" size={13}/> {t('drv_add', lang)}</button></header>
      {list.length === 0 && <div style={{ fontSize: 12.5, color: '#6B6557' }}>{t('drv_empty', lang)}</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
        {list.map(d => {
          const vs = s.vehicles.filter(v => v.driverId === d.id).map(v => v.plate);
          return (
            <button key={d.id} onClick={() => setOpen(d.id)} style={{ textAlign: 'left', padding: 10, border: '1px solid #E5DDC9', background: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, color: '#161413' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}><b>{d.name}</b><Icon name="edit" size={13} style={{ color: '#9A9281' }}/></div>
              <div style={{ color: '#6B6557' }}>{d.phone}</div>
              <div style={{ color: '#6B6557' }}>{t('drv_license', lang)} {d.licenseCat}{d.license ? `, ${d.license}` : ''}</div>
              <div style={{ color: d.status === 'active' ? '#1F4F2C' : '#8A1B1B', fontSize: 11 }}>{t(d.status === 'active' ? 'drv_active' : 'drv_inactive', lang)}{vs.length ? `, ${vs.join(', ')}` : ''}</div>
            </button>
          );
        })}
      </div>
      {open && <DriverModal id={open === 'new' ? null : open} transporterId={transporterId} onClose={() => setOpen(null)} lang={lang}/>}
    </section>
  );
};

// ─── DUT not paid yet: edit by the DNTT agent ──────────────────────
const EditBillModal = ({ billId, onClose, lang }) => {
  const s = useDut();
  const toast = useToast();
  const b = sel.bill(s, billId);
  const [f, setF] = React.useState(() => ({ ...b, departure: toDateInput(b.departure) }));
  if (!b) return null;
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const vehicles = sel.vehiclesOf(s, b.transporterId);
  const drivers = sel.driversOf(s, b.transporterId);
  const goods = DUT_GOODS.find(g => g.code === f.goodsCode) || DUT_GOODS[0];
  const dep = fromDateInput(f.departure);
  const ok = f.from !== f.to && +f.qty > 0 && !!dep && f.vehicle && f.driver.trim();
  const save = () => {
    dutActions.updateBill(billId, { from: f.from, to: f.to, departure: dep, goodsCode: f.goodsCode, unit: f.unit, qty: +f.qty, value: +f.value || 0, vehicle: f.vehicle, driver: f.driver.trim(), note: f.note || '' });
    toast(`${billId} : ${t('ed_saved', lang)}`);
    onClose();
  };
  return (
    <DutModal title={`${t('bill_edit', lang)} ${b.id}`} onClose={onClose} width={640} footer={<>
      <button style={ghostBtn()} onClick={onClose}>{t('ed_cancel', lang)}</button>
      <button style={{ ...primaryBtn(), opacity: ok ? 1 : .5 }} disabled={!ok} onClick={save}><Icon name="check" size={14}/> {t('ed_save', lang)}</button>
    </>}>
      <p style={{ fontSize: 12, color: '#6B6557', marginTop: 0 }}>{t('bill_editNote', lang)}</p>
      <FieldRow>
        <Field label={t('bill_from', lang)}><Select value={f.from} onChange={v => set('from', v)} options={DUT_CITIES}/></Field>
        <Field label={t('bill_to', lang)}><Select value={f.to} onChange={v => set('to', v)} options={DUT_CITIES}/></Field>
      </FieldRow>
      {f.from === f.to && errText('bill_errSame', lang)}
      <Field label={t('bill_departure', lang)}><Input type="date" value={f.departure} onChange={v => set('departure', v)}/></Field>
      {!dep && errText('ed_errDate', lang)}
      <FieldRow>
        <Field label={t('bill_goods', lang)}><Select value={f.goodsCode} onChange={v => { const g = DUT_GOODS.find(x => x.code === v); setF(x => ({ ...x, goodsCode: v, unit: g ? g.unit : x.unit })); }} options={DUT_GOODS.map(g => ({ value: g.code, label: g.label }))}/></Field>
        <Field label={`${t('bill_qty', lang)} (${f.unit || goods.unit})`}><Input type="number" value={f.qty} onChange={v => set('qty', v)}/></Field>
        <Field label={t('bill_value', lang)}><Input type="number" value={f.value} onChange={v => set('value', v)}/></Field>
      </FieldRow>
      <FieldRow>
        <Field label={t('veh_plate', lang)}><Select value={f.vehicle} onChange={v => { const veh = sel.vehicle(s, v); setF(x => ({ ...x, vehicle: v, driver: veh ? veh.driver : x.driver })); }} options={vehicles.some(v => v.plate === f.vehicle) ? vehicles.map(v => ({ value: v.plate, label: `${v.plate}, ${v.brand}` })) : [{ value: f.vehicle, label: f.vehicle }, ...vehicles.map(v => ({ value: v.plate, label: `${v.plate}, ${v.brand}` }))]}/></Field>
        <Field label={t('veh_driver', lang)}><Input value={f.driver} onChange={v => set('driver', v)} list={`drv-${b.id}`}/><datalist id={`drv-${b.id}`}>{drivers.map(d => <option key={d.id} value={d.name}/>)}</datalist></Field>
      </FieldRow>
      <Field label={t('bill_note', lang)}><Input value={f.note || ''} onChange={v => set('note', v)}/></Field>
      <div style={{ fontSize: 11.5, color: '#6B6557' }}>{t('bill_priceNote', lang)} {fmtEur(TARIFF.priceEur)} ({fmtGNF(TARIFF.priceGnf)}).</div>
    </DutModal>
  );
};

Object.assign(window, {
  VEHICLE_TYPES, emptyTransporter, transporterToForm, transporterErrors, TransporterForm, RegisterTransporterModal, EditTransporterModal,
  VehicleModal, DriverModal, DriversSection, EditBillModal,
});
