import React, { useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Copy, HeartPulse, Mail, MessageCircle, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  CONDITIONS, EDUCATION, GENDERS, HEIGHT_FEET, HEIGHT_INCHES, INCOMES, LIFE_COVER, MEMBER_RELATIONS,
  NOMINEE_RELATIONS, PAY_TYPES, PAY_YEARS, SUM_INSURED, TILL_AGE,
  buildMessage, isMinorNominee, todayISO, validate,
  type Errors, type QuoteType, type Values,
} from './quoteFormModel';

const WHATSAPP_NUMBER = '917842494981';
const EMAIL = 'admin@financebrunch.in';

const controlClass =
  'h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';

interface FormApi {
  uid: string;
  values: Values;
  errors: Errors;
  set: (key: string, value: Values[string]) => void;
}

const FieldError = ({ message }: { message?: string }) =>
  message ? <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">{message}</p> : null;

const labelClass = 'mb-1.5 block text-sm font-semibold text-slate-800 dark:text-slate-200';

const TextField: React.FC<{
  api: FormApi; name: string; label: string; optional?: boolean; wide?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement>> = ({ api, name, label, optional, wide, ...props }) => (
  <div data-field={name} className={wide ? 'sm:col-span-2' : undefined}>
    <label htmlFor={`${api.uid}${name}`} className={labelClass}>
      {label} {!optional && <span className="text-red-500">*</span>}
    </label>
    <Input
      {...props}
      id={`${api.uid}${name}`}
      value={String(api.values[name] ?? '')}
      onChange={(e) => api.set(name, e.target.value)}
      aria-invalid={!!api.errors[name]}
      className={controlClass}
    />
    <FieldError message={api.errors[name]} />
  </div>
);

const SelectField: React.FC<{ api: FormApi; name: string; label: string; options: string[] }> = ({ api, name, label, options }) => (
  <div data-field={name}>
    <label htmlFor={`${api.uid}${name}`} className={labelClass}>
      {label} <span className="text-red-500">*</span>
    </label>
    <select
      id={`${api.uid}${name}`}
      value={String(api.values[name] ?? '')}
      onChange={(e) => api.set(name, e.target.value)}
      aria-invalid={!!api.errors[name]}
      className={controlClass}
    >
      <option value="">Select</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
    <FieldError message={api.errors[name]} />
  </div>
);

const chipClass = (checked: boolean) =>
  `inline-flex cursor-pointer items-center rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-blue-500 ${
    checked
      ? 'border-blue-600 bg-blue-600 text-white dark:border-cyan-500 dark:bg-cyan-600'
      : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
  }`;

const Choice: React.FC<{ api: FormApi; name: string; label: string; options: string[] }> = ({ api, name, label, options }) => (
  <fieldset data-field={name}>
    <legend className={labelClass}>{label} <span className="text-red-500">*</span></legend>
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <label key={o} className={chipClass(api.values[name] === o)}>
          <input type="radio" className="sr-only" name={`${api.uid}${name}`} checked={api.values[name] === o} onChange={() => api.set(name, o)} />
          {o}
        </label>
      ))}
    </div>
    <FieldError message={api.errors[name]} />
  </fieldset>
);

const Details: React.FC<{ api: FormApi; name: string; placeholder: string }> = ({ api, name, placeholder }) => (
  <div data-field={name} className="mt-3">
    <Textarea
      aria-label={placeholder}
      placeholder={placeholder}
      value={String(api.values[name] ?? '')}
      onChange={(e) => api.set(name, e.target.value)}
      maxLength={300}
      className="rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
    />
    <FieldError message={api.errors[name]} />
  </div>
);

const YesNo: React.FC<{ api: FormApi; name: string; label: string; detail: string }> = ({ api, name, label, detail }) => (
  <div className="sm:col-span-2">
    <Choice api={api} name={name} label={label} options={['Yes', 'No']} />
    {api.values[name] === 'Yes' && <Details api={api} name={`${name}_details`} placeholder={detail} />}
  </div>
);

/** Name, date of birth, gender, height and weight: shared by the proposer and family members. */
const BodyFields: React.FC<{ api: FormApi; prefix: string }> = ({ api, prefix }) => (
  <>
    <TextField api={api} name={`${prefix}dob`} label="Date of birth" type="date" min="1920-01-01" max={todayISO()} />
    <Choice api={api} name={`${prefix}gender`} label="Gender" options={GENDERS} />
    <fieldset data-field={`${prefix}height`}>
      <legend className={labelClass}>Height <span className="text-red-500">*</span></legend>
      <div className="grid grid-cols-2 gap-2">
        {([['ft', HEIGHT_FEET], ['in', HEIGHT_INCHES]] as const).map(([unit, options]) => (
          <select
            key={unit}
            aria-label={`Height in ${unit === 'ft' ? 'feet' : 'inches'}`}
            value={String(api.values[`${prefix}height_${unit}`] ?? '')}
            onChange={(e) => api.set(`${prefix}height_${unit}`, e.target.value)}
            className={controlClass}
          >
            <option value="">{unit}</option>
            {options.map((o) => <option key={o} value={o}>{o} {unit}</option>)}
          </select>
        ))}
      </div>
      <FieldError message={api.errors[`${prefix}height`]} />
    </fieldset>
    <TextField api={api} name={`${prefix}weight`} label="Weight (kg)" type="number" inputMode="decimal" min={2} max={250} />
  </>
);

const HealthFields: React.FC<{ api: FormApi; prefix: string }> = ({ api, prefix }) => {
  const name = `${prefix}conditions`;
  const selected = (api.values[name] as string[] | undefined) ?? [];
  // "None" and actual conditions are mutually exclusive.
  const toggle = (c: string) => {
    if (selected.includes(c)) return api.set(name, selected.filter((s) => s !== c));
    api.set(name, c === 'None' ? ['None'] : [...selected.filter((s) => s !== 'None'), c]);
  };

  return (
    <>
      <YesNo api={api} name={`${prefix}tobacco`} label="Smoking, tobacco or gutka?" detail="How much per day, and for how many years" />
      <YesNo api={api} name={`${prefix}alcohol`} label="Alcohol?" detail="How often, and how much" />
      <fieldset data-field={name} className="sm:col-span-2">
        <legend className={labelClass}>Pre-existing health problems <span className="text-red-500">*</span></legend>
        <div className="flex flex-wrap gap-2">
          {CONDITIONS.map((c) => (
            <label key={c} className={chipClass(selected.includes(c))}>
              <input type="checkbox" className="sr-only" checked={selected.includes(c)} onChange={() => toggle(c)} />
              {c}
            </label>
          ))}
        </div>
        <FieldError message={api.errors[name]} />
        {selected.some((c) => c !== 'None') && (
          <Details api={api} name={`${name}_details`} placeholder="Which problem, since when, and any medicines or treatment" />
        )}
      </fieldset>
    </>
  );
};

const Section: React.FC<{ title: string; hint?: string; children: React.ReactNode }> = ({ title, hint, children }) => (
  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-sm">
    <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
    {hint && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{hint}</p>}
    <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">{children}</div>
  </div>
);

const QuoteForm: React.FC<{ type: QuoteType }> = ({ type }) => {
  const uid = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const nextMemberId = useRef(1);
  const [values, setValues] = useState<Values>({});
  const [errors, setErrors] = useState<Errors>({});
  const [members, setMembers] = useState<number[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const set: FormApi['set'] = (key, value) => {
    setValues((v) => ({ ...v, [key]: value }));
    // Clear this field's error as the visitor corrects it.
    const errorKey = key.replace(/height_(ft|in)$/, 'height');
    setErrors((e) => {
      if (!(errorKey in e)) return e;
      const { [errorKey]: _removed, ...rest } = e;
      return rest;
    });
  };
  const api: FormApi = { uid, values, errors, set };

  const addMember = () => {
    const id = nextMemberId.current++;
    setMembers((m) => [...m, id]);
    setErrors(({ plan_type: _removed, ...rest }) => rest);
  };

  const whatsappUrl = (text: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate(type, values, members);
    setErrors(found);
    if (Object.keys(found).length) {
      toast.error('Please complete the highlighted fields.');
      requestAnimationFrame(() => {
        const first = Array.from(formRef.current?.querySelectorAll<HTMLElement>('[data-field]') ?? [])
          .find((el) => el.dataset.field! in found);
        first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        first?.querySelector<HTMLElement>('input, select, textarea')?.focus({ preventScroll: true });
      });
      return;
    }
    const text = buildMessage(type, values, members);
    setMessage(text);
    window.open(whatsappUrl(text), '_blank', 'noopener,noreferrer');
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Details copied.');
    } catch {
      toast.error('Could not copy. Please use WhatsApp or email instead.');
    }
  };

  // Nothing is stored or sent by the website itself, so never claim the advisor has received it.
  if (message) {
    return (
      <div role="status" className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-white dark:bg-slate-900 p-8 text-center shadow-sm">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
        <h3 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">One last step: press Send in WhatsApp</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
          Your details are filled into a WhatsApp message to our advisor. We receive them only after you send it.
        </p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild className="w-full rounded-xl bg-emerald-600 text-white hover:bg-emerald-500 sm:w-auto">
            <a href={whatsappUrl(message)} target="_blank" rel="noopener noreferrer"><MessageCircle className="mr-2 h-4 w-4" />Open WhatsApp</a>
          </Button>
          <Button asChild variant="outline" className="w-full rounded-xl sm:w-auto">
            <a
              href={`mailto:${EMAIL}?subject=${encodeURIComponent(`${type === 'health' ? 'Health' : 'Term'} insurance enquiry`)}`}
              onClick={() => copy(message)}
            >
              <Mail className="mr-2 h-4 w-4" />Email instead
            </a>
          </Button>
          <Button variant="outline" onClick={() => copy(message)} className="w-full rounded-xl sm:w-auto">
            <Copy className="mr-2 h-4 w-4" />Copy details
          </Button>
        </div>
        <p className="mt-3 text-xs text-slate-500">"Email instead" copies your details so you can paste them into the email.</p>
        <Button variant="ghost" onClick={() => setMessage(null)} className="mt-4 text-blue-600 dark:text-cyan-400">Edit my details</Button>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-6">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Fields marked <span className="text-red-500">*</span> are required. It takes about 5 minutes.
      </p>

      <Section title="Proposer details" hint="The person who takes the policy and pays the premium.">
        <TextField api={api} name="p_name" label="Full name (as in Aadhaar)" autoComplete="name" wide />
        <TextField api={api} name="p_mobile" label="Mobile number" type="tel" autoComplete="tel" placeholder="10-digit mobile" />
        <TextField api={api} name="p_email" label="Email ID" type="email" autoComplete="email" placeholder="name@example.com" />
        <BodyFields api={api} prefix="p_" />
        <TextField api={api} name="p_city" label="City / Town" autoComplete="address-level2" />
        <TextField api={api} name="p_pincode" label="Pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} />
        <TextField api={api} name="p_occupation" label="Occupation" />
        {type === 'term' && (
          <>
            <SelectField api={api} name="p_income" label="Annual income" options={INCOMES} />
            <SelectField api={api} name="p_education" label="Education" options={EDUCATION} />
          </>
        )}
      </Section>

      <Section title="Proposer's health" hint="Please tell us everything honestly. Hiding a problem can lead to claim rejection later.">
        <HealthFields api={api} prefix="p_" />
        {type === 'term' && (
          <YesNo api={api} name="p_family_history" label="Did a parent or sibling have heart disease, cancer or diabetes before age 60?" detail="Who, which disease, and at what age" />
        )}
      </Section>

      {type === 'health' ? (
        <Section title="Policy you want">
          <Choice api={api} name="plan_type" label="Cover for" options={['Only me', 'Me + family']} />
          <SelectField api={api} name="plan_sum_insured" label="Sum insured wanted" options={SUM_INSURED} />
          <YesNo api={api} name="plan_existing" label="Any existing health policy?" detail="Company, sum insured, since which year, any claims" />
        </Section>
      ) : (
        <Section title="Cover you want">
          <SelectField api={api} name="plan_cover" label="Life cover amount" options={LIFE_COVER} />
          <SelectField api={api} name="plan_till_age" label="Cover till age" options={TILL_AGE} />
          <Choice api={api} name="plan_pay_type" label="Premium payment type" options={PAY_TYPES} />
          {values.plan_pay_type === 'Limited pay' && <SelectField api={api} name="plan_pay_years" label="Pay premiums for" options={PAY_YEARS} />}
          <YesNo api={api} name="plan_existing" label="Any existing life insurance?" detail="Company, cover amount, since which year" />
        </Section>
      )}

      {type === 'health' && values.plan_type === 'Me + family' && (
        <>
          {members.map((id, i) => (
            <Section key={id} title={`Family member ${i + 1}`}>
              <SelectField api={api} name={`m${id}_relation`} label="Relation" options={MEMBER_RELATIONS} />
              <TextField api={api} name={`m${id}_name`} label="Full name" />
              <BodyFields api={api} prefix={`m${id}_`} />
              <HealthFields api={api} prefix={`m${id}_`} />
              <Button type="button" variant="ghost" onClick={() => setMembers((m) => m.filter((x) => x !== id))} className="justify-self-start text-red-600 sm:col-span-2">
                <Trash2 className="mr-2 h-4 w-4" />Remove member {i + 1}
              </Button>
            </Section>
          ))}
          <Button type="button" variant="outline" onClick={addMember} className="w-full rounded-xl border-dashed border-blue-300 py-6 text-blue-600 dark:border-cyan-800 dark:text-cyan-400">
            <Plus className="mr-2 h-4 w-4" />Add family member
          </Button>
        </>
      )}

      {type === 'term' && (
        <Section title="Nominee details" hint="The person who will receive the money if something happens to the proposer.">
          <TextField api={api} name="nominee_name" label="Nominee full name" />
          <SelectField api={api} name="nominee_relation" label="Relation with proposer" options={NOMINEE_RELATIONS} />
          <TextField api={api} name="nominee_dob" label="Nominee date of birth" type="date" min="1920-01-01" max={todayISO()} />
          <Choice api={api} name="nominee_gender" label="Nominee gender" options={GENDERS} />
          <TextField api={api} name="nominee_mobile" label="Nominee mobile (optional)" type="tel" optional />
        </Section>
      )}

      {type === 'term' && isMinorNominee(values) && (
        <Section title="Appointee details" hint="Your nominee is under 18, so name an adult to receive the money on their behalf.">
          <TextField api={api} name="appointee_name" label="Appointee full name" />
          <SelectField api={api} name="appointee_relation" label="Relation with nominee" options={NOMINEE_RELATIONS} />
          <TextField api={api} name="appointee_dob" label="Appointee date of birth" type="date" min="1920-01-01" max={todayISO()} />
          <TextField api={api} name="appointee_mobile" label="Appointee mobile" type="tel" />
        </Section>
      )}

      <Section title="Declaration">
        {([
          ['declare_true', 'I declare that all the details above, including health conditions and habits, are true and complete. I understand that wrong or hidden information can lead to rejection of the proposal or of a claim.'],
          ['declare_consent', 'I agree that Finance Brunch may use these details, including health information, to get insurance quotes and process my policy with insurance companies.'],
        ] as const).map(([name, text]) => (
          <div key={name} data-field={name} className="sm:col-span-2">
            <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={!!values[name]} onChange={(e) => set(name, e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600" />
              <span>{text}</span>
            </label>
            <FieldError message={errors[name]} />
          </div>
        ))}
      </Section>

      <Button type="submit" size="lg" className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 py-6 text-base font-bold text-white shadow-xl shadow-blue-600/30 hover:from-blue-500 hover:to-cyan-500">
        <MessageCircle className="mr-2 h-5 w-5" />Send details on WhatsApp
      </Button>
      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        Please do not include Aadhaar or PAN numbers. See our <Link to="/privacy-policy" className="underline">Privacy Policy</Link>.
      </p>
    </form>
  );
};

interface InsuranceQuoteFormProps {
  activeTab: QuoteType;
  onTabChange: (tab: QuoteType) => void;
}

export const InsuranceQuoteForm: React.FC<InsuranceQuoteFormProps> = ({ activeTab, onTabChange }) => (
  <section id="insurance-quote" className="scroll-mt-20 bg-slate-50 dark:bg-slate-950 py-16 md:py-24 transition-colors">
    <div className="container mx-auto max-w-3xl px-4 md:px-6">
      <div className="mb-10 text-center">
        <Badge variant="outline" className="mb-3 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-cyan-400 border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/60">
          Get a Quote
        </Badge>
        <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {activeTab === 'health' ? 'Health Insurance' : 'Term Insurance'} Enquiry Form
        </h2>
        <p className="mt-4 text-base text-slate-600 dark:text-slate-400">
          {activeTab === 'health'
            ? "Share your and your family's details and we will help you find a suitable health policy."
            : 'Share your details and we will help you choose a suitable life cover.'}
        </p>
        <div className="mt-6 inline-flex gap-1 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
          {([['health', 'Health Insurance', HeartPulse], ['term', 'Term Insurance', ShieldCheck]] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              aria-pressed={activeTab === id}
              onClick={() => onTabChange(id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === id ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />{label}
            </button>
          ))}
        </div>
      </div>

      {/* Both stay mounted so switching tabs keeps what was typed. */}
      <div hidden={activeTab !== 'health'}><QuoteForm type="health" /></div>
      <div hidden={activeTab !== 'term'}><QuoteForm type="term" /></div>
    </div>
  </section>
);
