// Fields, validation and message building for the health and term insurance quote forms.

export type QuoteType = 'health' | 'term';

/** Flat form state. Multi-select values (health conditions) are string arrays. */
export type Values = Record<string, string | string[] | boolean | undefined>;
export type Errors = Record<string, string>;

export const GENDERS = ['Male', 'Female', 'Other'];
export const HEIGHT_FEET = ['1', '2', '3', '4', '5', '6', '7'];
export const HEIGHT_INCHES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
export const CONDITIONS = [
  'None', 'Diabetes', 'High BP', 'Thyroid', 'Heart problem', 'Asthma / breathing',
  'Kidney problem', 'Liver problem', 'Cancer', 'Past surgery / hospital stay', 'Other',
];
export const MEMBER_RELATIONS = [
  'Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Father-in-law', 'Mother-in-law',
];
export const NOMINEE_RELATIONS = [...MEMBER_RELATIONS, 'Brother', 'Sister', 'Other'];
export const SUM_INSURED = ['₹5 lakh', '₹10 lakh', '₹15 lakh', '₹25 lakh', '₹50 lakh', '₹1 crore', 'Not sure, please suggest'];
export const INCOMES = ['Below ₹3 lakh', '₹3–5 lakh', '₹5–10 lakh', '₹10–15 lakh', '₹15–25 lakh', 'Above ₹25 lakh'];
export const EDUCATION = ['Below 10th', '10th', '12th / Intermediate', 'Graduate', 'Post graduate', 'Professional (CA, Doctor, Engineer…)'];
export const LIFE_COVER = ['₹50 lakh', '₹75 lakh', '₹1 crore', '₹1.5 crore', '₹2 crore', '₹3 crore or more', 'Not sure, please suggest'];
export const TILL_AGE = ['60 years', '65 years', '70 years', '75 years', '85 years', 'Not sure, please suggest'];
export const PAY_TYPES = ['Regular pay', 'Limited pay', 'Not sure'];
export const PAY_YEARS = ['5 years', '7 years', '10 years', '12 years', '15 years', '20 years', 'Till age 60', 'Not sure, please suggest'];

const str = (v: Values, key: string) => String(v[key] ?? '').trim();
const list = (v: Values, key: string) => (Array.isArray(v[key]) ? (v[key] as string[]) : []);

export const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const ageOn = (dob: string): number => {
  const [y, m, d] = dob.split('-').map(Number);
  const now = new Date();
  const beforeBirthday = now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d);
  return now.getFullYear() - y - (beforeBirthday ? 1 : 0);
};

export const isMinorNominee = (v: Values) => {
  const dob = str(v, 'nominee_dob');
  return dob !== '' && dob <= todayISO() && ageOn(dob) < 18;
};

const MOBILE = /^[6-9]\d{9}$/;
const cleanMobile = (s: string) => s.replace(/[\s-]/g, '').replace(/^(\+91|91(?=\d{10}$)|0)/, '');

/** Returns an error message per invalid field. `members` holds the ids of added family members. */
export function validate(type: QuoteType, v: Values, members: number[]): Errors {
  const errors: Errors = {};

  const required = (key: string, message = 'This field is required') => {
    if (!str(v, key)) errors[key] = message;
  };
  const dob = (key: string) => {
    required(key);
    const value = str(v, key);
    if (value && (value > todayISO() || value < '1920-01-01')) errors[key] = 'Enter a valid date of birth';
  };
  const mobile = (key: string, optional = false) => {
    if (!optional) required(key);
    const value = str(v, key);
    if (value && !MOBILE.test(cleanMobile(value))) errors[key] = 'Enter a 10-digit mobile number';
  };
  const yesNo = (key: string) => {
    required(key, 'Please choose Yes or No');
    if (str(v, key) === 'Yes') required(`${key}_details`, 'Please add the details');
  };
  const person = (p: string) => {
    required(`${p}name`);
    dob(`${p}dob`);
    required(`${p}gender`, 'Please choose one');
    if (!str(v, `${p}height_ft`) || !str(v, `${p}height_in`)) errors[`${p}height`] = 'Choose feet and inches';
    required(`${p}weight`);
    const weight = Number(str(v, `${p}weight`));
    if (str(v, `${p}weight`) && !(weight >= 2 && weight <= 250)) errors[`${p}weight`] = 'Enter weight in kg (2–250)';
    yesNo(`${p}tobacco`);
    yesNo(`${p}alcohol`);
    const conditions = list(v, `${p}conditions`);
    if (!conditions.length) errors[`${p}conditions`] = 'Select at least one, or "None"';
    else if (!conditions.includes('None')) required(`${p}conditions_details`, 'Please add the details');
  };

  person('p_');
  mobile('p_mobile');
  required('p_email');
  if (str(v, 'p_email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(v, 'p_email'))) errors.p_email = 'Enter a valid email address';
  required('p_city');
  required('p_pincode');
  if (str(v, 'p_pincode') && !/^\d{6}$/.test(str(v, 'p_pincode'))) errors.p_pincode = 'Enter a 6-digit pincode';
  required('p_occupation');

  if (type === 'health') {
    required('plan_type', 'Please choose one');
    required('plan_sum_insured');
    if (str(v, 'plan_type') === 'Me + family') {
      if (!members.length) errors.plan_type = 'Add at least one family member below';
      members.forEach((id) => {
        required(`m${id}_relation`);
        person(`m${id}_`);
      });
    }
  } else {
    required('p_income');
    required('p_education');
    yesNo('p_family_history');
    required('plan_cover');
    required('plan_till_age');
    required('plan_pay_type', 'Please choose one');
    if (str(v, 'plan_pay_type') === 'Limited pay') required('plan_pay_years');
    required('nominee_name');
    required('nominee_relation');
    dob('nominee_dob');
    required('nominee_gender', 'Please choose one');
    mobile('nominee_mobile', true);
    if (isMinorNominee(v)) {
      required('appointee_name');
      required('appointee_relation');
      dob('appointee_dob');
      const appointeeDob = str(v, 'appointee_dob');
      if (appointeeDob && !errors.appointee_dob && ageOn(appointeeDob) < 18) errors.appointee_dob = 'The appointee must be 18 or older';
      mobile('appointee_mobile');
    }
  }

  yesNo('plan_existing');
  if (!v.declare_true) errors.declare_true = 'Please confirm the declaration';
  if (!v.declare_consent) errors.declare_consent = 'Your consent is needed to send the details';
  return errors;
}

/** Plain-text summary sent to the advisor. */
export function buildMessage(type: QuoteType, v: Values, members: number[]): string {
  const line = (label: string, key: string) => (str(v, key) ? `${label}: ${str(v, key)}` : '');
  const yesNo = (label: string, key: string) =>
    str(v, key) === 'Yes' ? `${label}: Yes (${str(v, `${key}_details`)})` : `${label}: ${str(v, key)}`;
  const person = (p: string) => {
    const conditions = list(v, `${p}conditions`);
    return [
      line('Name', `${p}name`),
      line('Date of birth', `${p}dob`),
      line('Gender', `${p}gender`),
      `Height: ${str(v, `${p}height_ft`)} ft ${str(v, `${p}height_in`)} in`,
      line('Weight (kg)', `${p}weight`),
      yesNo('Tobacco', `${p}tobacco`),
      yesNo('Alcohol', `${p}alcohol`),
      conditions.includes('None')
        ? 'Health problems: None'
        : `Health problems: ${conditions.join(', ')} (${str(v, `${p}conditions_details`)})`,
    ];
  };

  const lines = [
    `*${type === 'health' ? 'Health' : 'Term'} Insurance enquiry*`,
    '',
    '*Proposer*',
    ...person('p_'),
    line('Mobile', 'p_mobile'),
    line('Email', 'p_email'),
    line('City', 'p_city'),
    line('Pincode', 'p_pincode'),
    line('Occupation', 'p_occupation'),
  ];

  if (type === 'health') {
    lines.push('', '*Policy wanted*', line('Cover for', 'plan_type'), line('Sum insured', 'plan_sum_insured'), yesNo('Existing health policy', 'plan_existing'));
    if (str(v, 'plan_type') === 'Me + family') {
      members.forEach((id, i) => lines.push('', `*Family member ${i + 1}*`, line('Relation', `m${id}_relation`), ...person(`m${id}_`)));
    }
  } else {
    lines.push(
      line('Annual income', 'p_income'),
      line('Education', 'p_education'),
      yesNo('Family history before 60', 'p_family_history'),
      '',
      '*Cover wanted*',
      line('Life cover', 'plan_cover'),
      line('Cover till age', 'plan_till_age'),
      line('Premium payment', 'plan_pay_type'),
      str(v, 'plan_pay_type') === 'Limited pay' ? line('Pay for', 'plan_pay_years') : '',
      yesNo('Existing life insurance', 'plan_existing'),
      '',
      '*Nominee*',
      line('Name', 'nominee_name'),
      line('Relation', 'nominee_relation'),
      line('Date of birth', 'nominee_dob'),
      line('Gender', 'nominee_gender'),
      line('Mobile', 'nominee_mobile'),
    );
    if (isMinorNominee(v)) {
      lines.push('', '*Appointee*', line('Name', 'appointee_name'), line('Relation', 'appointee_relation'), line('Date of birth', 'appointee_dob'), line('Mobile', 'appointee_mobile'));
    }
  }

  lines.push('', 'I confirm these details are true and agree to Finance Brunch using them for insurance quotes.');
  // Keep intentional blank separators, drop empty optional fields.
  return lines.filter((l, i) => l !== '' || lines[i + 1]?.startsWith('*') || lines[i + 1]?.startsWith('I confirm')).join('\n');
}
