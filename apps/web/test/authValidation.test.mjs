import test from 'node:test';
import assert from 'node:assert/strict';

import {
  authErrorMessage,
  isPasswordValid,
  isValidEmail,
  isValidOtp,
  normalizeOtp,
  passwordChecks,
  passwordStrength,
} from '../src/lib/authValidation.js';

test('email validation accepts normal addresses and rejects malformed ones', () => {
  assert.equal(isValidEmail('director@sankara.ug'), true);
  assert.equal(isValidEmail('a.b+tag@school.co.uk'), true);
  assert.equal(isValidEmail('director'), false);
  assert.equal(isValidEmail('a@b'), false);
  assert.equal(isValidEmail(''), false);
});

test('password policy requires length, a letter and a number', () => {
  assert.deepEqual(passwordChecks('abc12345'), { length: true, letter: true, number: true });
  assert.equal(isPasswordValid('abc12345'), true);
  assert.equal(isPasswordValid('short1'), false);
  assert.equal(isPasswordValid('onlyletters'), false);
  assert.equal(isPasswordValid('12345678'), false);
});

test('password strength scales with checks and length', () => {
  assert.equal(passwordStrength('').score, 0);
  assert.equal(passwordStrength('weak').score, 1);
  assert.equal(passwordStrength('goodpass1').score, 2);
  assert.equal(passwordStrength('muchlongerpass1').score, 3);
});

test('OTP input normalises to six digits', () => {
  assert.equal(normalizeOtp('12 34-56'), '123456');
  assert.equal(normalizeOtp('1234567'), '123456');
  assert.equal(normalizeOtp('abc'), '');
  assert.equal(isValidOtp('123456'), true);
  assert.equal(isValidOtp('12345'), false);
});

test('auth errors are translated to actionable messages', () => {
  assert.equal(
    authErrorMessage({ status: 429, message: 'Too many requests' }),
    'Too many attempts. Wait a minute and try again.'
  );
  assert.equal(
    authErrorMessage({ status: 400, response: { message: 'Failed to authenticate.' } }),
    'Incorrect email or password.'
  );
  assert.equal(
    authErrorMessage({ status: 400, response: { message: 'Failed to send email.' } }),
    'Email delivery is not configured yet. Contact your administrator.'
  );
  assert.equal(
    authErrorMessage({ status: 400, response: { message: 'The token is invalid or expired.' } }),
    'That link is invalid or has expired. Request a new one.'
  );
  assert.equal(
    authErrorMessage({ status: 400, response: { data: { password: { message: 'Too short.' } } } }),
    'Too short.'
  );
  assert.equal(authErrorMessage(null, 'Fallback'), 'Fallback');
});
