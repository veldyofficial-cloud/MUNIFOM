const form = document.querySelector('#inquiry-form');
const errorBox = document.querySelector('#form-error');
const submitButton = document.querySelector('#submit-button');
const success = document.querySelector('#success');
const formHeading = document.querySelector('.form-heading');
const submitLabel = submitButton.textContent.trim();
const expectationCount = document.querySelector('#expectations-count');
const expectationLimit = document.querySelector('#expectations-limit');

function clearErrors() {
  errorBox.hidden = true;
  errorBox.textContent = '';
  form.querySelectorAll('.invalid').forEach((element) => element.classList.remove('invalid'));
  form.querySelectorAll('[aria-invalid]').forEach((element) => element.removeAttribute('aria-invalid'));
  form.querySelectorAll('[aria-errormessage]').forEach((element) => element.removeAttribute('aria-errormessage'));
}

function showError(message, element) {
  errorBox.textContent = message;
  errorBox.hidden = false;
  if (element) {
    element.classList.add('invalid');
    element.setAttribute('aria-invalid', 'true');
    const target = element.matches('input, textarea')
      ? element
      : element.querySelector('input:not(:disabled), textarea:not(:disabled)');
    if (target) {
      target.setAttribute('aria-invalid', 'true');
      target.setAttribute('aria-errormessage', 'form-error');
    }
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (target) target.focus({ preventScroll: true });
  } else {
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function selectedValues(name) {
  return [...form.querySelectorAll('input[name="' + name + '"]:checked')].map((input) => input.value);
}

function syncOtherFields() {
  form.querySelectorAll('[data-other-for]').forEach((input) => {
    const selected = selectedValues(input.dataset.otherFor).includes('기타');
    input.closest('.other-field').hidden = !selected;
    input.disabled = !selected;
    input.required = selected;
  });
}

function syncExpectationCount(showLimit = false) {
  const count = selectedValues('expectations').length;
  expectationCount.textContent = count + ' / 2개 선택';
  expectationLimit.hidden = !showLimit;
}

function syncFormState() {
  syncOtherFields();
  const checked = [...form.querySelectorAll('input[name="expectations"]:checked')];
  checked.slice(2).forEach((input) => { input.checked = false; });
  syncOtherFields();
  syncExpectationCount(checked.length > 2);
}

function getSubmission() {
  const data = new FormData(form);
  const text = (name) => String(data.get(name) || '').trim();
  const interests = data.getAll('interests').map(String);
  const expectations = data.getAll('expectations').map(String);
  const personality = text('personality');
  return {
    schemaVersion: 2,
    applicantName: text('applicantName'),
    phone: text('phone'),
    location: text('location'),
    studentName: text('studentName'),
    birthDate: text('birthDate'),
    classType: text('classType'),
    classLanguage: text('classLanguage'),
    interests,
    interestsOther: interests.includes('기타') ? text('interestsOther') : '',
    expectations,
    expectationsOther: expectations.includes('기타') ? text('expectationsOther') : '',
    personality,
    personalityOther: personality === '기타' ? text('personalityOther') : '',
    preferredSchedule: text('preferredSchedule'),
    alternativeSchedule: text('alternativeSchedule'),
    notes: text('notes'),
  };
}

function validBirthDate(value) {
  if (!/^\d{6}$/.test(value)) return false;
  const year = 2000 + Number(value.slice(0, 2));
  const month = Number(value.slice(2, 4));
  const day = Number(value.slice(4, 6));
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

function validate(submission) {
  const field = (name) => form.elements.namedItem(name);
  const group = (name) => form.querySelector('[data-required-group="' + name + '"]');
  if (!submission.applicantName) return ['신청자 성함을 입력해 주세요.', field('applicantName')];
  if (!submission.phone) return ['연락처를 입력해 주세요.', field('phone')];
  const phoneDigits = submission.phone.replace(/\D/g, '');
  if (submission.phone.length > 30 || !/^\+?\d[\d ()-]*$/.test(submission.phone)
    || phoneDigits.length < 7 || phoneDigits.length > 15) {
    return ['연락처를 확인해 주세요. 해외 연락처는 국가번호를 포함해 주세요.', field('phone')];
  }
  if (!submission.location) return ['거주 국가 및 도시를 입력해 주세요.', field('location')];
  if (!submission.studentName) return ['수강생 이름을 입력해 주세요.', field('studentName')];
  if (!validBirthDate(submission.birthDate)) return ['생년월일을 실제 날짜의 숫자 6자리로 입력해 주세요. 예: 150317', field('birthDate')];
  if (!submission.classType) return ['희망 수업 방식을 선택해 주세요.', group('classType')];
  if (!submission.classLanguage) return ['희망 수업 언어를 선택해 주세요.', group('classLanguage')];
  if (!submission.interests.length) return ['관심 활동을 하나 이상 선택해 주세요.', group('interests')];
  if (submission.interests.includes('기타') && !submission.interestsOther) return ['기타 관심 활동을 입력해 주세요.', field('interestsOther')];
  if (!submission.expectations.length) return ['기대하는 성과를 하나 이상 선택해 주세요.', group('expectations')];
  if (submission.expectations.length > 2) return ['기대하는 성과는 최대 2개까지 선택해 주세요.', group('expectations')];
  if (submission.expectations.includes('기타') && !submission.expectationsOther) return ['기타 기대하는 성과를 입력해 주세요.', field('expectationsOther')];
  if (!submission.personality) return ['수강생의 평소 성향을 선택해 주세요.', group('personality')];
  if (submission.personality === '기타' && !submission.personalityOther) return ['수강생의 평소 성향을 직접 입력해 주세요.', field('personalityOther')];
  if (!submission.preferredSchedule) return ['희망 요일 및 시간을 현지 시간 기준으로 입력해 주세요.', field('preferredSchedule')];

  const limits = {
    applicantName: 80, location: 160, studentName: 80,
    interestsOther: 300, expectationsOther: 300, personalityOther: 300,
    preferredSchedule: 300, alternativeSchedule: 300, notes: 2000,
  };
  for (const [name, limit] of Object.entries(limits)) {
    if (submission[name].length > limit) return ['입력 내용은 ' + limit + '자 이내로 작성해 주세요.', field(name)];
  }
  return null;
}

form.addEventListener('input', clearErrors);
form.addEventListener('change', (event) => {
  clearErrors();
  let exceeded = false;
  if (event.target.name === 'expectations' && event.target.checked
    && selectedValues('expectations').length > 2) {
    event.target.checked = false;
    exceeded = true;
  }
  syncOtherFields();
  if (event.target.name === 'expectations') syncExpectationCount(exceeded);
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitButton.disabled) return;
  clearErrors();
  const submission = getSubmission();
  const invalid = validate(submission);
  if (invalid) return showError(...invalid);

  submitButton.disabled = true;
  submitButton.textContent = '상담 신청서를 보내고 있어요…';
  form.setAttribute('aria-busy', 'true');
  try {
    const response = await fetch('https://affinity-universe-studio.vercel.app/api/munifom', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(submission),
    });
    const body = await response.json().catch(() => ({}));
    if (response.status === 400) return showError(body.error || '입력 내용을 확인해 주세요.');
    if (response.status === 429) return showError('잠시 후 다시 시도해 주세요.');
    if (!response.ok || body.ok !== true) throw new Error('Submission failed');
    form.hidden = true;
    formHeading.hidden = true;
    success.hidden = false;
    success.focus({ preventScroll: true });
    success.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch {
    showError('신청서를 보내지 못했습니다. 잠시 후 다시 시도해 주세요.');
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = submitLabel;
    form.removeAttribute('aria-busy');
  }
});

document.querySelector('#again-button').addEventListener('click', () => {
  form.reset();
  clearErrors();
  syncFormState();
  success.hidden = true;
  formHeading.hidden = false;
  form.hidden = false;
  form.scrollIntoView({ behavior: 'smooth' });
  form.elements.namedItem('applicantName').focus({ preventScroll: true });
});

window.addEventListener('pageshow', syncFormState);
syncFormState();

