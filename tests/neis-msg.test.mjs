// 나이스 입력 — 웹앱이 통합앱(오토핫키)으로 넘기는 한 줄(saenggibu.html 의 sgbNeisMsg).
// 오토핫키는 JSON 을 못 읽어 칸은 \x1f, 줄은 \x1e 로 잇는다(app/ynhs-app.ahk 의 NeisParse 가 같은 모양을 읽는다).
// 글 속에 구분 문자가 섞여 와도 줄이 어긋나지 않는지, 윈도 줄바꿈(\r\n)이 엔터 하나로 바뀌는지 본다. 이름은 지어낸 것이다.
//
// 실행: node tests/neis-msg.test.mjs   (설치 필요 없음)
import fs from 'node:fs';

const HTML = fs.readFileSync(import.meta.dirname + '/../saenggibu.html', 'utf8');
const code = HTML.match(/<script id="sgbParser">([\s\S]*?)<\/script>/)[1];
const P = new Function(code + ';return { sgbNeisMsg, sgbNeisBytes };')();

let pass = 0, fail = 0;
const check = (n, c, x) => c ? (pass++, console.log('  ✅', n))
                             : (fail++, console.log('  ❌', n, x !== undefined ? '\n       → ' + JSON.stringify(x) : ''));

const rows = [
  { n: '1', nm: '김가람', v: '첫 줄\r\n둘째 줄' },
  { n: '2', nm: '이나래', v: '' },
  { n: '3', nm: '박다솜', v: '구분\x1e문자\x1f섞임 😀' },
];
const m = P.sgbNeisMsg('1-3', 'ja', '자율', 1500, rows);
const lines = m.split('\x1e');
check('머리 + 학생 3줄', lines.length === 4, lines.length);
check('머리 = neis1·반·영역키·영역 이름·한도', lines[0] === ['neis1', '1-3', 'ja', '자율', '1500'].join('\x1f'), lines[0]);
check('줄마다 번호·이름·글 세 칸', lines.slice(1).every(l => l.split('\x1f').length === 3), lines);
check('\\r\\n → \\n', lines[1].split('\x1f')[2] === '첫 줄\n둘째 줄', lines[1]);
check('빈 글도 줄은 남는다(번호 차례 유지)', lines[2] === ['2', '이나래', ''].join('\x1f'), lines[2]);
check('글 속 구분 문자는 지운다', lines[3].split('\x1f')[2] === '구분문자섞임 😀', lines[3]);
check('바이트는 지운 뒤 글 기준', P.sgbNeisBytes(lines[3].split('\x1f')[2]) === 3 * 6 + 1 + 4, P.sgbNeisBytes(lines[3].split('\x1f')[2]));

console.log(`\n${pass} 통과 · ${fail} 실패`);
if (fail) process.exit(1);
