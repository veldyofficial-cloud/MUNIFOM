const form = document.querySelector('#inquiry-form');
const errorBox = document.querySelector('#form-error');
const submitButton = document.querySelector('#submit-button');

function clearErrors() {
  errorBox.hidden = true;
  errorBox.textContent = '';
  form.querySelectorAll('.invalid').forEach((element) => element.classList.remove('invalid'));
  form.querySelectorAll('[aria-invalid]').forEach((element) => element.removeAttribute('aria-invalid'));
}

function showError(message, element) {
  errorBox.textContent = message;
  errorBox.hidden = false;
  if (element) {
    element.classList.add('invalid');
    if (element.matches('input, textarea')) element.setAttribute('aria-invalid', 'true');
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (element.matches('input, textarea')) element.focus({ preventScroll: true });
  }
}

function getSubmission() {
  const data = new FormData(form);
  return {
    phone: String(data.get('phone') || '').trim(),
    interests: data.getAll('interests').map(String),
    expectation: String(data.get('expectation') || ''),
    notes: String(data.get('notes') || '').trim(),
  };
}

function validate(submission) {
  if (!submission.phone) return ['문의하실 때 사용한 전화번호를 입력해 주세요.', form.elements.phone];
  if (!/^[+\d][\d\s()+-]{7,29}$/.test(submission.phone)) return ['연락처를 확인해 주세요.', form.elements.phone];
  if (!submission.interests.length) return ['아이의 관심사를 하나 이상 선택해 주세요.', form.querySelector('[data-required-group="interests"]')];
  if (!submission.expectation) return ['이번 상담에서 기대하시는 변화를 선택해 주세요.', form.querySelector('[data-required-group="expectation"]')];
  return null;
}

form.addEventListener('input', clearErrors);
form.addEventListener('change', clearErrors);
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearErrors();
  const submission = getSubmission();
  const invalid = validate(submission);
  if (invalid) return showError(...invalid);

  submitButton.disabled = true;
  submitButton.textContent = '아이의 이야기를 전달하고 있어요…';
  try {
    const response = await fetch('https://munifom-inquiry-api.veldy-1025.chatgpt.site/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(submission),
    });
    if (response.status === 404) return showError('해당 번호의 기존 문의를 찾지 못했습니다. 문의하실 때 사용한 번호를 확인해 주세요.', form.elements.phone);
    if (response.status === 409) return showError('같은 번호의 문의가 여러 건 있습니다. 담당자에게 직접 알려주세요.', form.elements.phone);
    if (!response.ok) throw new Error('Submission failed');
    form.hidden = true;
    document.querySelector('#success').hidden = false;
    document.querySelector('#success').focus();
  } catch {
    showError('신청서를 보내지 못했습니다. 잠시 후 다시 시도해 주세요.');
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = '아이의 이야기 전달하기';
  }
});

document.querySelector('#again-button').addEventListener('click', () => {
  form.reset();
  clearErrors();
  document.querySelector('#success').hidden = true;
  form.hidden = false;
  form.scrollIntoView({ behavior: 'smooth' });
});
