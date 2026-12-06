export const MAX_ASSET_SERIAL_LENGTH = 128;

function incrementLetters(value) {
  const letters = [...value];

  // Carry through Z or z while preserving the case of each position.
  for (let index = letters.length - 1; index >= 0; index -= 1) {
    const letter = letters[index];

    if (letter !== 'Z' && letter !== 'z') {
      letters[index] = String.fromCharCode(letter.charCodeAt(0) + 1);
      return letters.join('');
    }

    letters[index] = letter === 'Z' ? 'A' : 'a';
  }

  return letters[0] + letters.join('');
}

export function incrementAssetSerial(serialNumber) {
  const match = /([0-9]+|[A-Za-z]+)([^0-9A-Za-z]*)$/.exec(serialNumber);

  if (!match) return `${serialNumber}1`;

  const [, value, suffix] = match;
  const next = /^[0-9]/.test(value)
    ? (BigInt(value) + 1n).toString().padStart(value.length, '0')
    : incrementLetters(value);

  return serialNumber.slice(0, match.index) + next + suffix;
}
