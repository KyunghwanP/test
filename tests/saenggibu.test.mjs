// 생기부 보조자료(saenggibu.html) — 엑셀 해석, 저장 문서 모양, 실제 화면(올리기·학생별·활동별·창체 일정).
//
// 엑셀은 검사가 직접 만든다(지어낸 이름). 실제 통합 엑셀의 모양을 따랐다:
//  - 시트 이름 앞 꼬리표 <자>·<진>·<개>·<누>, '<자or진>' 처럼 둘 중 고름
//  - 머리 줄 위 '⊙ 활  동  명:' 안내 칸, 수학과처럼 A열에 '00⊙ …' 가 한 번 더 있는 시트
//  - 활동명 칸이 다른 시트에서 복사돼 온 시트(학급 임원 시트에 '학생회 임원'), 부서 칸에 활동명이 들어간 시트
//  - 숨김 시트(Base), 꼬리표 없는 조회 시트, 창체 일정(월·일·교시) 시트
//  - 서식: 로봇 시트에 원본처럼 HY헤드라인M 머리, 병합, 파란 머리줄, 숨긴 A열, 가로 인쇄 — 그리고
//    여러 사람 손을 탄 듯 본문 글꼴을 나눔고딕 14 로 섞어 둔다(내려받으면 돋움 10 으로 맞춰져야 한다)
// Firebase 는 모듈 주소를 가로채 메모리 대역으로 바꾼다.
//
// 설치: npm i -D xlsx@0.18.5 exceljs@4.4.0 playwright
import { chromium } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import XLSX from 'xlsx';
import ExcelJS from 'exceljs';

const ROOT = import.meta.dirname + '/..';
const HTML = fs.readFileSync(ROOT + '/saenggibu.html', 'utf8');
const XLSXJS = fs.readFileSync(ROOT + '/node_modules/xlsx/dist/xlsx.full.min.js', 'utf8');
const EXCELJS = fs.readFileSync(ROOT + '/node_modules/exceljs/dist/exceljs.min.js', 'utf8');

let pass = 0, fail = 0;
const check = (n, c, x) => c ? (pass++, console.log('  ✅', n))
                             : (fail++, console.log('  ❌', n, x !== undefined ? '\n       → ' + JSON.stringify(x).slice(0, 400) : ''));

// ── 엑셀 만들기 ──
const XSS = '<img src=x onerror=window.__xss=1>';
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
function sheets({ dropOfficers = false, robotText = '로봇 코딩 캠프에 참여하여 센서 제어를 익힘.' } = {}) {
  const list = [
    ['<누>창의(1학년 창체)', [
      ['창의교육부', null, null, '⊙ 활  동  명:', null, '1학년 창의적 체험활동 상황'],
      [null, null, null, '⊙ 입력 영역:', null, '창의적 체험활동 누가기록'],
      ['월', '일', '요일', '교시', '이수시간', '자율', '동아리', '봉사', '진로', '활동 영역', '활동 내용'],
      [3, 9, '월', 1, 1, 1, null, null, null, '자율·자치활동', '도서관 활용교육'],
      [],
      [3, 11, '수', 7, 1, null, 1, null, null, '동아리활동', '동아리 편성'],
      [3, 13, '금', 5, 1, null, null, null, 1, null, '진로 롤모델 조사'],   // 활동 영역 칸이 비어도 진로 시간 칸으로
      ['3월 소계', null, null, null, 3, 1, 1, 0, 1, null, null],            // 활동 내용 없음 — 화면에선 없는 줄
      ['1학기 진로 소계', null, null, null, 16, 0, 0, 0, 16, null, '이수시간은 학급별로 상이'],   // 내용 칸에 메모가 있어도 소계는 없는 줄
      [3, 20, '금', 6, 1, 1, null, null, null, '자율·자치활동', null],       // 활동 내용 없음
    ]],
    ['<누>창의(봉사)', [
      ['창의교육부', null, null, '⊙ 활  동  명:', null, '교과학습도우미'],
      [null, null, null, '⊙ 입력 영역:', null, '봉사활동 누가기록'],
      [null, null, null, '⊙ 유의 사항:', null, '학교교육계획에 의해 실시한 봉사활동과 학교장이 승인한 개인 봉사활동만 입력합니다.\n반별 일괄등록 시 결시 학생이 자동으로 빠지지 않으므로 출결을 확인한 뒤 등록합니다.\n개인 봉사활동의 영역은 입력되지 않습니다.'],
      // 원본 프로젝트 봉사처럼: 머리 이름 없는 요일 칸, 한 칸에 회차가 줄바꿈으로 여러 개
      ['연번', '학년', '반', '번호', '성명', '시작일자', null, '시간', '봉사활동내용'],
      [1, 3, 2, 5, '박나래', '2026.03.09.\n2026.03.16.', '월\n월', '6\n6', '교과학습도우미'],   // 원본처럼 3학년이 먼저 — 내려받아도 이 차례
      [2, 1, 1, 1, '김가람', '2026.04.10.', '금', 4, '헌혈'],
      [3, 2, 1, 1, '이보람', '2026.05.02.', '토', 2, '도서관 정리'],   // 학번 어긋남 — 편성표엔 2-1-2 이보람
    ]],
    ['<자or진>과중(로봇공학)-2차', [
      [null, '과학중점부', null, null, '⊙ 활  동  명:', null, '진로탐색 로봇공학 캠프'],
      [null, null, null, null, '⊙ 입력 영역:', null, '자율활동 특기사항 or 진로활동 특기사항'],
      [null, null, null, null, '⊙ 입력 경로:', null, '[학생생활]-[창의적체험활동]'],
      [null, null, null, null, '⊙ 유의 사항:', null, '담임 교사가 최종 수정'],
      [null, '순번', '학년', '반', '번호', '성명', '자기 평가서', '기재 내용'],
      ['10101', 1, 1, 1, 1, '김가람', '로봇에 관심이 있어 참여함.', robotText],
      ['10102', 2, 1, 1, 2, XSS, '평가 <script>', '문안에 <b>태그</b> 가 섞임.'],
      [null, '합계', null, null, null, null, null, null],
      ['10103', 3, 1, 1, 3, '최다온', '', ''],
    ]],
    ['<자or진>수학과(수학대중화강연 1,2차)-1차', [
      ['00⊙ 활  동  명:', '수학과', null, null, '⊙ 활  동  명:', null, '수학 대중화 강연 1차, 2차'],
      ['00⊙ 입력 영역:', null, null, null, '⊙ 입력 영역:', null, '자율·자치활동 특기사항 or 진로활동 특기사항'],
      ['학년반번호', '순번', '학년', '반', '번호', '성명', '기재 내용', 'b=k+n'],
      ['10101', 1, 1, 1, 1, '김가람', '수학 대중화 강연을 청취함.', 'x'],
    ]],
    ['<자>생활(학급 임원)-2차', [
      [null, '생활교육부', null, null, '⊙ 활  동  명:', null, '학생회 임원'],
      [null, '순번', '학년', '반', '번호', '성명', '직책', '기재 내용'],
      ['30205', 1, 3, 2, 5, '박나래', '반장', '학급 반장으로 활동함.'],
    ]],
    ['<자>생활(학생회 임원)-2차', [
      [null, '생활교육부', null, null, '⊙ 활  동  명:', null, '학생회 임원'],
      [null, '순번', '학년', '반', '번호', '성명', '직책', '기재 내용'],
      ['20101', 1, 2, 1, 1, '이보람', '회장', '학생회장으로 활동함.'],
    ]],
    ['<개>연구부(수업량유연화)-2차-3차(수정)', [
      [null, '수업량 유연화', null, null, '⊙ 활  동  명:', null, '수업량 유연화'],
      [null, '순번', '학년', '반', '번호', '성명', '주제', '기재 내용'],
      ['30205', 1, 3, 2, 5, '박나래', '정보 비대칭', '정보 비대칭을 탐구함.'],
    ]],
    ['Base', [[null], ['학년', '반', '번호', '성명'], [1, 1, 1, '김가람']]],
    ['학생 개인별 조회', [['학년', '반', '번호', '성명', '기재 내용'], [1, 1, 1, '김가람', '중복']]],
    ['<자>메모', [['그냥 메모']]],
  ];
  return dropOfficers ? list.filter(([n]) => !n.includes('학급 임원')) : list;
}
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'sgb-'));
const BLUE = 'FF0066FF';
const thin = { style: 'thin' }, box = { top: thin, left: thin, bottom: thin, right: thin };
async function xlsxFile(name, opts) {
  const wb = new ExcelJS.Workbook();
  for (const [sname, aoa] of sheets(opts)) {
    const ws = wb.addWorksheet(sname);
    aoa.forEach((row, i) => row.forEach((v, j) => { if (v != null) ws.getRow(i + 1).getCell(j + 1).value = v; }));
    if (sname === 'Base') ws.state = 'veryHidden';
    if (sname.includes('1학년 창체')) {
      for (let r = 4; r <= 11; r++) for (let c = 1; c <= 11; c++) ws.getRow(r).getCell(c).border = box;
      for (let c = 1; c <= 11; c++) Object.assign(ws.getRow(9).getCell(c), {
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF00' } }, font: { name: '돋움', size: 10, bold: true },
        border: { ...box, bottom: { style: 'medium' } } });
      ws.mergeCells('A5:D5');                           // 월 사이 빈 줄을 묶어 둔 칸
    }
    if (sname.includes('로봇')) {
      ws.getColumn(1).hidden = true;                   // 원본처럼 학번 열을 숨겨 둔다
      ws.getColumn(7).width = 50; ws.getColumn(8).width = 81;
      ws.mergeCells('B1:D1'); ws.mergeCells('E1:F1');
      ws.getCell('B1').font = { name: 'HY헤드라인M', size: 16 };
      for (let c = 2; c <= 8; c++) Object.assign(ws.getRow(5).getCell(c), {
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: BLUE } },
        font: { name: '돋움', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }, border: box });
      for (let r = 6; r <= 9; r++) for (let c = 2; c <= 8; c++) Object.assign(ws.getRow(r).getCell(c), {
        font: { name: '나눔고딕', size: 14 }, border: box, alignment: { vertical: 'top', wrapText: c >= 7 } });
      ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
      ws.properties.tabColor = { argb: 'FFFFFF00' };   // 아래 시트 탭 색
      ws.getRow(6).height = 120;                        // 원본 줄 높이(사람이 맞춰 둔 것)
      ws.getCell('H7').font = { name: '나눔고딕', size: 14, bold: true, color: { argb: 'FFFF0000' } };   // 표시해 둔 칸(빨강 · 굵게)
    }
  }
  const f = path.join(TMP, name);
  await wb.xlsx.writeFile(f);
  return f;
}
// 칸 이름이 맞지 않는 시트 — 올리기 미리보기에서 경고해야 한다(그대로 올리면 문안 복사가 안 된다)
const FILE_ODD = path.join(TMP, 'sgb-odd.xlsx');
{
  const wb = new ExcelJS.Workbook();
  const put = (ws, aoa) => aoa.forEach((row, i) => row.forEach((v, j) => { if (v != null) ws.getRow(i + 1).getCell(j + 1).value = v; }));
  put(wb.addWorksheet('<개>국어(이름 다른 칸)'), [[null, '⊙ 활  동  명:', null, '이름 다른 칸'],
    ['학년', '반', '번호', '성명', '작성할 글'], [1, 1, 1, '김가람', '문안인데 칸 이름이 낯설다.']]);
  put(wb.addWorksheet('<자>교무(정상)'), [[null, '⊙ 활  동  명:', null, '정상'],
    ['학년', '반', '번호', '성명', '자기 평가서', '기재 내용'], [1, 1, 2, '박나래', '평가', '문안.']]);
  await wb.xlsx.writeFile(FILE_ODD);
}
// 부서가 시트를 하나씩 바로 올린다 — 김 선생님이 처음 올리고, 이 선생님이 고쳐 올리고, 이름을 바꿔 다시 낸다
async function oneSheet(fname, sheets) {
  const wb = new ExcelJS.Workbook();
  for (const [name, aoa] of sheets) aoa.forEach((row, i) => row.forEach((v, j) => {
    if (v != null) (wb.getWorksheet(name) || wb.addWorksheet(name)).getRow(i + 1).getCell(j + 1).value = v; }));
  const f = path.join(TMP, fname); await wb.xlsx.writeFile(f); return f;
}
const readHead = (title, dept = '교무부') => [[dept, null, '⊙ 활  동  명:', null, title], ['학년', '반', '번호', '성명', '기재 내용']];
const FILE_K1 = await oneSheet('dept-k1.xlsx', [['<자>교무(독서 토론)', [...readHead('독서 토론'), [1, 1, 1, '김가람', '독서 토론에 참여함.'], [1, 1, 2, '박나래', '토론 사회를 봄.']]]]);
const FILE_K2 = await oneSheet('dept-k2.xlsx', [['<자>교무(독서 토론)', [...readHead('독서 토론'), [1, 1, 1, '김가람', '다른 선생님이 고친 문안.']]]]);
const FILE_K3 = await oneSheet('dept-k3.xlsx', [['<자>교무(독서토론 활동)', [...readHead('독서 토론'), [1, 1, 1, '김가람', '이름을 바꿔 낸 새 판.']]]]);
const FILE_K4 = await oneSheet('dept-k4.xlsx', [['<자>생활(학생회 임원)', [[null, '생활교육부', null, null, '⊙ 활  동  명:', null, '학생회 임원'],
  [null, '순번', '학년', '반', '번호', '성명', '직책', '기재 내용'], ['20101', 1, 2, 1, 1, '이보람', '회장', '학생회장으로 행사를 이끎.']]]]);
// 부서가 학생회 임원 문안을 고쳐 다시 낸 판(관리자 줄 고치기 검사 — 부서 것이 이긴다)
const FILE_K5 = await oneSheet('dept-k5.xlsx', [['<자>생활(학생회 임원)', [[null, '생활교육부', null, null, '⊙ 활  동  명:', null, '학생회 임원'],
  [null, '순번', '학년', '반', '번호', '성명', '직책', '기재 내용'], ['20101', 1, 2, 1, 1, '이보람', '회장', '부서가 고친 학생회장 문안.']]]]);
const FILE_CL = await oneSheet('dept-cl.xlsx', [
  ['<자>교무(강연)-1차', [...readHead('강연 1'), [1, 1, 1, '김가람', '첫 강연.']]],
  ['<자>교무(강연)-2차', [...readHead('강연 2'), [1, 1, 1, '김가람', '둘째 강연.']]]]);
// 활동명이 같은 기존 활동이 있을 때(선생님 2026-12-21 화면 — 「2학기 봉사활동 실적_1221(수정).xlsx」): 기존 시트와 시트 이름이 달라 새로 추가로 잡힌다
const volHead = [['창의교육부', null, null, '⊙ 활  동  명:', null, '봉사활동 실적'], [null, null, null, '⊙ 입력 영역:', null, '봉사활동 누가기록'],
  ['연번', '학년', '반', '번호', '성명', '시작일자', '종료일자', '시간', '봉사활동내용']];
const FILE_V1 = await oneSheet('vol-1.xlsx', [['<누>창의(봉사실적)', [...volHead,
  [1, 1, 1, 1, '김가람', '2026.09.01.', '2026.09.01.', 2, '교내 환경 정화'],
  [2, 1, 1, 1, '김가람', '2026.09.15.', '2026.09.15.', 3, '급식 도우미'],
  [3, 1, 1, 2, '최다온', '2026.09.01.', '2026.09.01.', 2, '교내 환경 정화']]]]);
const FILE_V2 = await oneSheet('vol-2.xlsx', [['2학기 봉사활동 내역 (2)', [...volHead,
  [1, 1, 1, 1, '김가람', '2026.09.01.', '2026.09.01.', 2, '교내 환경 정화'],          // 같은 줄
  [2, 1, 1, 1, '김가람', '2026.09.15.', '2026.09.15.', 4, '급식 도우미'],             // 고친 줄(3 → 4시간)
  [3, 1, 1, 2, '최다온', '2026.09.01.', '2026.09.01.', 2, '교내  환경 정화'],         // 같은 줄(띄어쓰기만 다름)
  [4, 1, 1, 2, '최다온', '2026.10.20.', '2026.10.20.', 1, '도서관 정리']]]]);          // 새 줄
const FILE_V3 = await oneSheet('vol-3.xlsx', [['2학기 봉사활동 내역 (3)', [...volHead,
  [1, 1, 1, 1, '김가람', '2026.09.01.', '2026.09.01.', 2, '교내 환경 정화'],
  [2, 1, 1, 1, '김가람', '2026.09.15.', '2026.09.15.', 3, '급식 도우미'],
  [3, 1, 1, 2, '최다온', '2026.09.01.', '2026.09.01.', 2, '교내 환경 정화'],
  [4, 1, 1, 2, '최다온', '2026.10.20.', '2026.10.20.', 1, '도서관 정리']]]]);          // 기존 줄은 모두 그대로 + 새 줄 하나
// 같은 이름의 활동이 둘(1학기 · 2학기 실적을 따로 올려 둔 뒤) — 2학기 것을 고쳐 시트 이름을 또 바꿔 낸 파일(선생님 2026-12-21 「따로 추가」 한 뒤의 일)
const FILE_W2 = await oneSheet('vol-w2.xlsx', [['2학기 봉사활동 내역 (2)', [...volHead,
  [1, 1, 1, 1, '김가람', '2026.10.31.', '2026.10.31.', 3, '생태 정화 활동'],
  [2, 1, 1, 2, '최다온', '2026.10.31.', '2026.10.31.', 3, '생태 정화 활동'],
  [3, 1, 1, 2, '최다온', '2026.11.20.', '2026.11.20.', 2, '도서관 정리']]]]);
const FILE_W3 = await oneSheet('vol-w3.xlsx', [['2학기 봉사활동 내역 (3)', [...volHead,
  [1, 1, 1, 1, '김가람', '2026.10.31.', '2026.10.31.', 3, '생태 정화 활동'],
  [2, 1, 1, 2, '최다온', '2026.10.31.', '2026.10.31.', 3, '생태 정화 활동'],
  [3, 1, 1, 2, '최다온', '2026.11.20.', '2026.11.20.', 4, '도서관 정리'],            // 고친 줄(2 → 4시간)
  [4, 1, 1, 1, '김가람', '2026.12.01.', '2026.12.01.', 1, '급식 도우미']]]]);          // 새 줄
// 한 칸에 회차가 줄바꿈으로 여러 개인데 줄 사이를 한 줄씩 띄어 쓴 칸(선생님 2026-12-22 화면 — 프로젝트 봉사: 날짜 7줄 · 시간 7줄 · 활동내용은 빈 줄을 끼워 13줄)
const PJ_DAYS = ['2026.03.11.', '2026.03.18.', '2026.03.25.', '2026.04.01.', '2026.04.08.', '2026.05.20.', '2026.06.10.'];
const PJ_WHAT = ['주제를 정함', '기획안을 씀', '대본을 씀', '인터뷰를 함', '영상을 찍음', '영상을 편집함', '캠페인을 펼침'];
const FILE_PJ = await oneSheet('vol-pj.xlsx', [['<누>창의(프로젝트 봉사)', [
  ['창의교육부', null, null, '⊙ 활  동  명:', null, '프로젝트 봉사활동 실적'], [null, null, null, '⊙ 입력 영역:', null, '봉사활동 누가기록'],
  ['연번', '학년', '반', '번호', '성명', '정규 동아리명', '교시', '시작일자', '요일', '활동내용', '시간', '봉사활동영역', '학교/개인', '장소/기관명'],
  [1, 1, 1, 1, '김가람', '창공', Array(7).fill('6').join('\n'), PJ_DAYS.join('\n'), Array(7).fill('수').join('\n'), PJ_WHAT.join('\n\n'), Array(7).fill('1').join('\n'),
    '캠페인활동', '학교', '영남고등학교']]]]);
// 파일 이름은 영문으로 — Playwright 가 괄호·한글이 섞인 이름은 조용히 못 넘긴다(파일 0개)
const FILE1 = await xlsxFile('sgb-4.xlsx');
const FILE2 = await xlsxFile('sgb-5.xlsx', { dropOfficers: true, robotText: '로봇 코딩 캠프에서 센서 제어를 익히고 발표함.' });

// ── 1. 해석 (페이지의 순수 함수 블록을 그대로) ──
console.log('\n[해석]');
const code = HTML.match(/<script id="sgbParser">([\s\S]*?)<\/script>/)[1];
const P = new Function(code + ';return { sgbParseBook, sgbBuildDocs, sgbBookToSheets, sgbSheetInfo, sgbCompare, sgbMerge, sgbFormOf, sgbExportPlan, sgbRowHeight, sgbVolunteerRows, sgbMismatches, sgbOddSheets, sgbActKey, sgbStamp, sgbLookalikes, sgbApplyFix, sgbFresh, sgbRosterView, sgbMisFor, sgbAreaTags, sgbNeisBytes, sgbNeisLimit, sgbDiff, sgbUsed, sgbRowEdit, sgbApplyRowFix, sgbRowFixUpload, sgbRowSig, sgbActRecount, sgbRowUpd, sgbRowUpdUpload, sgbFreshRow, sgbHomeAt, sgbHomeActs, sgbHomeStus, sgbXlGroup, SGB_XL_GROUPS, sgbEff, sgbRelKind, sgbStuChip, sgbClassChip, sgbFreshRow, sgbRosterChip, sgbMovedNow, sgbSeenAt, sgbLookDiff, sgbLookMerge, sgbLookPick };')();
const wb1 = XLSX.read(fs.readFileSync(FILE1), { type: 'buffer' });
const parsed = P.sgbParseBook(P.sgbBookToSheets(XLSX, wb1));
const act = t => parsed.activities.find(a => a.sheet.includes(t));

check('활동 6 · 창체 일정 1', parsed.activities.length === 6 && parsed.schedules.length === 1,
  [parsed.activities.map(a => a.sheet), parsed.schedules.length]);
check('숨김 시트·꼬리표 없는 시트·머리 줄 없는 시트는 건너뛰고 까닭을 남긴다',
  parsed.skipped.length === 3 && parsed.skipped.some(s => s.name === 'Base' && s.why.includes('숨긴'))
  && parsed.skipped.some(s => s.name === '학생 개인별 조회') && parsed.skipped.some(s => s.name === '<자>메모'), parsed.skipped);
const robot = act('로봇');
check('로봇 — 꼬리표 자·진, 부서, 활동명, 입력 영역·경로·유의 사항',
  robot.tags.join() === '자,진' && robot.dept === '과학중점부' && robot.title === '진로탐색 로봇공학 캠프'
  && robot.area.startsWith('자율활동') && robot.path.includes('창의적체험활동') && robot.note.includes('최종 수정'), robot);
check('로봇 — 기재 칸·학생 글 칸을 알아본다', robot.body === '기재 내용' && robot.self === '자기 평가서' && robot.extra.length === 0, robot);
check('로봇 — 합계 줄·빈 줄은 빼고 2건, 반별 수', robot.count === 2 && robot.byClass['1-1'] === 2, robot);
check('로봇 — 차수 2', robot.rounds.join() === '2');
const math = act('수학');
check('수학 — A열의 00⊙ 를 두고도 부서·활동명을 찾는다', math.dept === '수학과' && math.title === '수학 대중화 강연 1차, 2차', math);
check('수학 — 괄호 속 「1,2차」 는 차수가 아니다(차수 1)', math.rounds.join() === '1', math.rounds);
check('수학 — 학년반번호·b=k+n 같은 보조 칸은 버린다', math.extra.length === 0, math.extra);
const officer = act('학급 임원');
check('학급 임원 — 엑셀의 활동명(학생회 임원)을 쓰되 시트 이름도 남긴다', officer.title === '학생회 임원' && officer.short === '학급 임원', officer);
check('학급 임원 — 직책은 덧붙은 정보로', officer.extra.join() === '직책');
const flex = act('수업량');
check('수업량 유연화 — 부서 칸이 활동명과 같으면 시트 이름의 부서(연구부)', flex.dept === '연구부', flex.dept);
check('수업량 유연화 — 차수 2·3', flex.rounds.join() === '2,3', flex.rounds);
const vol = act('봉사');
check('봉사 — 기재 칸이 없으면 나머지 칸을 정보로', vol.body === '' && vol.extra.join() === '시작일자,요일,시간,봉사활동내용', vol);
check('머리 이름이 빈 칸이라도 요일 글자뿐이면 「요일」 로 읽는다', vol.extra[1] === '요일');
const sch = parsed.schedules[0];
check('창체 일정 — 1학년, 11칸, 중간 빈 줄은 자리 그대로(내려받을 때 원본 줄 자리)', sch.grade === 1 && sch.cols.length === 11 && sch.rows.length === 7
  && !sch.rows[1].v.some(Boolean)
  && sch.rows[0]?.v?.[10] === '도서관 활용교육', sch);
const s111 = parsed.students.find(s => s.g === 1 && s.c === 1 && s.n === 1);
check('학생 1-1-1 — 봉사·로봇·수학 3건', s111 && s111.items.length === 3 && s111.nm === '김가람', s111);
check('기재 문안이 빈 학생(1-1-3)은 학생 목록에 없다', !parsed.students.some(s => s.g === 1 && s.c === 1 && s.n === 3));

// ── 2. 저장 문서 ──
console.log('\n[저장 문서]');
const nested = o => Array.isArray(o) ? o.some(v => Array.isArray(v) || nested(v))
  : (o && typeof o === 'object') ? Object.values(o).some(nested) : false;
const built = P.sgbBuildDocs(parsed);
check('Firestore 가 못 담는 「배열 안 배열」이 어디에도 없다',
  ![...built.docs.values()].some(nested) && !nested(built.meta));
check('학생 문서 = 학생 수', [...built.docs.keys()].filter(k => k.startsWith('saenggibuStu/')).length === parsed.students.length);
check('명단(roster) — 반별 번호·이름·자료 건수', JSON.stringify(built.meta.roster['1-1']) === JSON.stringify([{ n: 1, nm: '김가람', k: 3 }, { n: 2, nm: XSS, k: 1 }]),
  built.meta.roster['1-1']);
const tiny = P.sgbBuildDocs(parsed, 50);
const rp = tiny.meta.activities.find(a => a.id === robot.id).parts;
const rows = [...tiny.docs].filter(([k]) => k.startsWith(`saenggibuAct/${robot.id}-1-`)).flatMap(([, v]) => v.rows);
check('활동 문서가 크면 조각낸다 — 조각 수가 목록에 남고, 합치면 원래 줄', rp['1'] === 2 && rows.length === 2, rp);
check('조각 크기 한도는 1MiB 보다 넉넉히 작다', /SGB_PART_BYTES = 600000/.test(code));

// ── 2-1. 다시 올릴 때 맞대 보기 · 합치기 ──
console.log('\n[맞대 보기 · 합치기]');
const parsed2 = P.sgbParseBook(P.sgbBookToSheets(XLSX, XLSX.read(fs.readFileSync(FILE2), { type: 'buffer' })));
const meta1 = P.sgbBuildDocs(parsed).meta;
const cmp = P.sgbCompare(meta1, parsed2);
check('같은 시트 이름 = 같은 활동 — 바뀐 것 1(로봇)', cmp.changed.length === 1 && cmp.changed[0].cur.id === robot.id, cmp.changed.map(x => x.cur.sheet));
check('그대로 5 (활동 4 + 창체 일정 1)', cmp.same.length === 5, cmp.same.map(x => x.cur.sheet));
check('이 파일에 없는 기존 시트 1(학급 임원), 추가 0', cmp.missing.length === 1 && cmp.missing[0].old.id === officer.id && cmp.added.length === 0);
check('처음 올릴 때는 전부 추가', P.sgbCompare(null, parsed).added.length === 7);
const noHash = { ...meta1, activities: meta1.activities.map(({ hash, ...a }) => a) };
check('지문 없는 옛 기록은 「바뀜」 으로 (같다고 넘기지 않는다)', P.sgbCompare(noHash, parsed2).same.length === 1);
const oldOfficer = meta1.activities.find(a => a.id === officer.id);
const merged = P.sgbMerge(parsed2, [{ a: oldOfficer, rows: parsed.actRows.get(officer.id) }], []);
const m325 = merged.students.find(x => x.g === 3 && x.c === 2 && x.n === 5);
check('남기면 — 활동 목록에 돌아오고 학생 문서에도 다시 들어간다', merged.activities.some(a => a.id === officer.id) && m325.items.length === 3, m325);
check('남긴 활동에 옛 조각 수(parts)는 안 따라온다 — 다시 센다', !('parts' in merged.activities.find(a => a.id === officer.id)));
const ordered = P.sgbMerge(parsed2, [{ a: oldOfficer, rows: parsed.actRows.get(officer.id) }], [], meta1.activities.map(a => a.id));
check('순서는 처음 올라간 차례대로 — 남긴 시트가 맨 뒤로 밀리지 않는다',
  ordered.activities.map(a => a.id).join() === meta1.activities.map(a => a.id).join(), ordered.activities.map(a => a.sheet));
const plusNew = P.sgbMerge(parsed, [], [], meta1.activities.filter(a => a.id !== robot.id).map(a => a.id));
check('목록에 없던 시트(새 시트)는 뒤에', plusNew.activities.at(-1).id === robot.id);

// ── 2-1b. 봉사활동 누가기록 한 표 ──
console.log('\n[봉사 누가기록]');
const VA = { id: 'v1', tags: ['누'], area: '봉사활동 누가기록', title: '교과학습도우미',
  extra: ['시작일자', '종료일자', '시간', '봉사활동영역', '학교/개인', '장소/주관기관명', '봉사활동내용'] };
const VP = { id: 'v2', tags: ['누'], area: '봉사활동 누가기록', title: '프로젝트 봉사활동 실적',
  extra: ['정규 동아리명', '교시', '시작일자', '요일', '활동내용', '시간', '봉사활동영역', '학교/개인', '장소/기관명'] };
const VX = { id: 'v3', tags: ['자'], area: '자율활동 특기사항', title: '다른 활동', extra: ['시작일자'] };
const vrows = P.sgbVolunteerRows([
  { a: 'v1', x: ['2026.04.10.', '2026.04.10.', '4', '캠페인활동', '학교', '영남고등학교', '헌혈'] },
  { a: 'v2', x: ['창공', '6\n6', '2026.03.11.\n2026.05.20.', '수\n수', '주제 선정\n결과 정리', '1\n1', '캠페인활동', '학교', '영남고등학교'] },
  { a: 'v3', x: ['2026.01.01.'] },
], id => ({ v1: VA, v2: VP, v3: VX })[id]);
check('봉사 시트 + 프로젝트 봉사(회차 둘) → 세 줄, 날짜 순', vrows.map(r => r.start).join() === '2026.03.11.,2026.04.10.,2026.05.20.', vrows.map(r => r.start));
check('칸 맞추기 — 내용·영역·학교/개인·장소·시간(프로젝트는 회차마다 같은 값을 되풀이)',
  vrows[0].content === '주제 선정' && vrows[2].content === '결과 정리' && vrows[0].area === '캠페인활동' && vrows[2].place === '영남고등학교'
  && vrows[1].end === '2026.04.10.' && vrows[0].end === '', vrows);
check('시간 누계 1 → 5 → 6', vrows.map(r => r.total).join() === '1,5,6');
check('봉사가 아닌 활동은 안 들어간다', !vrows.some(r => r.srcId === 'v3'));
{
  // 신고(선생님 2026-12-22): 프로젝트 봉사 한 칸에 7회차 — 날짜 7줄 · 시간 7줄인데 활동내용은 줄마다 한 줄씩 띄어 써서 13줄.
  // 가장 긴 13줄을 회차 수로 삼아 13줄로 쪼개졌고, 날짜 · 시간은 첫 줄에만 붙어 나머지 6시간이 누계에서 빠졌다(7시간이 1시간으로). 「빈 줄은 무시하면 될 것 같은데」
  const days = ['2026.03.11.', '2026.03.18.', '2026.03.25.', '2026.04.01.', '2026.04.08.', '2026.05.20.', '2026.06.10.'];
  const what = ['주제를 정함', '기획안을 씀', '대본을 씀', '인터뷰를 함', '영상을 찍음', '영상을 편집함', '캠페인을 펼침'];
  const of2 = id => ({ v2: VP })[id], rep = (v, n) => Array(n).fill(v).join('\n');
  const v7 = P.sgbVolunteerRows([{ a: 'v2', x: ['창공', rep('6', 7), days.join('\n'), rep('수', 7), what.join('\n\n'), rep('1', 7), '캠페인활동', '학교', '영남고등학교'] }], of2);
  const show = rs => rs.map(r => [r.start, r.hours, r.content, r.total]);
  check('줄 사이를 한 줄씩 띄어 쓴 칸(날짜 7줄 · 시간 7줄 · 내용은 빈 줄을 끼워 13줄) → 7회차(13줄로 쪼개지지 않는다)', v7.length === 7, show(v7));
  check('— 회차마다 날짜 · 내용 · 시간이 제 짝으로', v7.map(r => r.start).join() === days.join() && v7.map(r => r.content).join() === what.join() && v7.every(r => r.hours === '1'), show(v7));
  check('— 시간 누계가 7(예전에는 첫 줄의 1시간만 세었다), 영역 · 장소는 회차마다 되풀이', v7.at(-1).total === 7 && v7.every(r => r.area === '캠페인활동' && r.place === '영남고등학교'), show(v7));
  const vCr = P.sgbVolunteerRows([{ a: 'v2', x: ['창공', '6\r\n6\r\n', '2026.03.11.\r\n2026.05.20.\r\n', '수\r\n수', '주제 선정\r\n\r\n결과 정리\r\n\r\n', '1\r\n1\r\n', '캠페인활동', '학교', '영남고등학교'] }], of2);
  check('— 윈도 줄바꿈 · 칸 끝의 빈 줄도 회차로 세지 않는다(2회차 · 누계 2)', vCr.length === 2 && vCr.map(r => r.content).join() === '주제 선정,결과 정리' && vCr.at(-1).total === 2, show(vCr));
  const vHole = P.sgbVolunteerRows([{ a: 'v2', x: ['창공', rep('6', 3), '2026.03.11.\n2026.03.18.\n2026.03.25.', rep('수', 3), '주제 선정\n\n결과 정리', rep('1', 3), '캠페인활동', '학교', '영남고등학교'] }], of2);
  check('— 빈 줄이 자리를 맞춘 것이면(날짜 3줄 · 시간 3줄 · 내용 3줄 가운데 둘째가 빈 줄) 그 자리 그대로: 3회차 · 둘째 내용만 비고 · 누계 3',
    vHole.length === 3 && vHole.map(r => r.content).join('|') === '주제 선정||결과 정리' && vHole.at(-1).total === 3, show(vHole));
}
{
  const m = { g: 1, c: 1, n: 1, nm: '김철수', a: 'v1' };
  const vm = P.sgbVolunteerRows([{ a: 'v1', x: VA ? ['2026.04.10.', '', '4', '', '', '', '헌혈'] : [], _mis: m, _borrow: true }], id => ({ v1: VA })[id]);
  check('봉사 표 줄에도 어긋남 표시를 실어 보낸다(원 자료·빌려 온 것)', vm.length === 1 && vm[0].mis === m && vm[0].borrow === true, vm);
}

// ── 2-1c. 반·번호·이름 맞추기 ──
console.log('\n[반·번호·이름]');
// 지어낸 명렬 — 1-1-2 는 다른 이름(엑셀엔 XSS 이름), 2-1-1 은 명렬에 없고 그 이름은 2-1-2 에 있다
const ROSTER = [{ grade: '1', room: '01', num: '01', name: '김가람' }, { grade: 1, room: 1, num: 2, name: '최다온' },
  { grade: 3, room: 2, num: 5, name: '박 나래' }, { grade: 2, room: 1, num: 2, name: '이보람' }];
const mis = P.sgbMismatches(parsed.activities, parsed.actRows, ROSTER);
check('명렬과 맞대 보기 — 이름 다름 1(1-1-2), 명렬에 없는 학번 2(2-1-1 학생회·봉사)', mis.length === 3
  && mis.some(m => m.g === 1 && m.c === 1 && m.n === 2 && m.why === '이름이 명렬과 다름' && m.expect === '최다온')
  && mis.some(m => m.g === 2 && m.n === 1 && m.why === '명렬에 없는 학번'), mis);
check('그 이름이 명렬에서 실제로 어디 있는지 알려 준다(이보람 → 2-1-2)', mis.find(m => m.g === 2).hint === '2-1-2');
check('띄어쓰기·앞에 0 붙은 반·번호는 같은 것으로(박 나래, 01)', !mis.some(m => m.g === 3 || (m.g === 1 && m.n === 1)));
const selfOnly = P.sgbMismatches([{ id: 'q', sheet: 'S' }], new Map([['q', [{ g: 1, c: 1, n: 1, nm: '가' }, { g: 1, c: 1, n: 1, nm: '가' }, { g: 1, c: 1, n: 1, nm: '나' }]]]), []);
// 학생별 명단은 편성표(students/main)가 기준 — 시트에 이름이 없는 학생도 나오고, 반 인원도 편성표대로(선생님 지적 2026-10-28)
{
  const sheetR = { '1-1': [{ n: 1, nm: '김가람', k: 3 }, { n: 2, nm: '엉뚱이', k: 1 }], '2-1': [{ n: 1, nm: '(이보람)', k: 1 }], '4-9': [{ n: 1, nm: '한별', k: 2 }] };
  const rv = P.sgbRosterView(ROSTER, sheetR);
  const row = k => (rv[k] || []).map(r => `${r.n}/${r.nm}/${r.k}${r.extra ? '+' : ''}`).join('|');
  check('명단 — 편성표 이름·번호 차례, 자료 건수는 같은 번호에서', row('1-1') === '1/김가람/3|2/최다온/1', row('1-1'));
  check('명단 — 자료가 없는 학생·반도 편성표에 있으면 나온다(건수 0)', row('3-2') === '5/박 나래/0', row('3-2'));
  check('명단 — 시트에만 있는 학생(떠난 학생 등)은 그 반 맨 뒤에', row('2-1') === '2/이보람/0|1/(이보람)/1+', row('2-1'));
  check('명단 — 편성표에 없는 반도 시트에 있으면 나온다', row('4-9') === '1/한별/2+', row('4-9'));
  check('명단 — 편성표를 못 읽으면 시트에서 모은 명단 그대로', P.sgbRosterView([], sheetR) === sheetR && P.sgbRosterView(null, sheetR) === sheetR);
}
// 학번이 어긋난 자료도 일단 보이게 — 번호 학생에게도, 이름이 같은 학생에게도. 경고와 원 자료를 붙여서(선생님 요청 2026-10-28)
// 신고 그대로: 편성표 1-1-1 홍길동 · 1-1-2 김철수, 엑셀에는 1-1-1 김철수
{
  const book = [{ grade: 1, room: 1, num: 1, name: '홍길동' }, { grade: 1, room: 1, num: 2, name: '김철수' }];
  const mm = P.sgbMismatches([{ id: 'q', sheet: '<누>봉사' }], new Map([['q', [{ g: 1, c: 1, n: 1, nm: '김철수', a: 'q' }]]]), book);
  const f1 = P.sgbMisFor(mm, '1-1-1'), f2 = P.sgbMisFor(mm, '1-1-2');
  check('어긋남 — 1-1-1 홍길동에게는 자기 자료로 보이되 경고(원 자료 1-1-1 김철수)', f1.own.length === 1 && !f1.borrow.length
    && f1.own[0].nm === '김철수' && f1.own[0].expect === '홍길동', f1);
  check('어긋남 — 1-1-2 김철수에게도 빌려 와 보인다', f2.borrow.length === 1 && !f2.own.length && f2.borrow[0].n === 1 && f2.borrow[0].a === 'q', f2);
  const rv = P.sgbRosterView(book, { '1-1': [{ n: 1, nm: '김철수', k: 1 }] }, mm);
  check('어긋남 — 명단 두 학생 모두 ⚠, 1-1-2 건수에도 센다', rv['1-1'][0].warn && rv['1-1'][1].warn && rv['1-1'][0].k === 1 && rv['1-1'][1].k === 1, rv);
  check('어긋남 — 다른 학년의 같은 이름에게는 빌려 주지 않는다', !P.sgbMisFor([{ ...mm[0], hint: '1-1-2, 2-3-4' }], '2-3-4').borrow.length);
  check('어긋남 — 학적 변동은 경고·빌려 오기 없음', !P.sgbMisFor([{ ...mm[0], moved: true }], '1-1-2').borrow.length
    && !P.sgbMisFor([{ ...mm[0], moved: true }], '1-1-1').own.length);
  check('어긋남 — 같은 줄이 두 번 적혀도 한 번만 빌린다', P.sgbMisFor([mm[0], { ...mm[0] }], '1-1-2').borrow.length === 1);
}
const ROSTER2 = ROSTER.filter(x => x.name !== '이보람');                    // 이보람이 떠났다
const GONE = [{ grade: '2', name: '이보람', kind: '전출', date: '2026.05.10.' }];
const mv = P.sgbMismatches(parsed.activities, parsed.actRows, ROSTER2, GONE);
check('학적 변동 — 명렬에 없는 학번인데 떠난 학생 목록에 있으면 오류가 아니라 「학적 변동」(구분·날짜)',
  mv.filter(m => !m.moved).length === 1 && mv.some(m => m.moved && m.nm === '이보람' && m.kind === '전출' && m.date === '2026.05.10.'), mv);
check('같은 반에 그 이름이 아직 있으면 학적 변동으로 넘기지 않는다(번호만 잘못 적었을 수 있다)',
  !P.sgbMismatches(parsed.activities, parsed.actRows, ROSTER, GONE).some(m => m.moved));
const reuse = [...ROSTER2, { grade: 2, room: 1, num: 1, name: '새학생' }];      // 떠난 자리에 다른 학생이 들어옴
check('떠난 학생 번호를 다른 학생이 받았어도 학적 변동', P.sgbMismatches(parsed.activities, parsed.actRows, reuse, GONE).some(m => m.moved && m.nm === '이보람'));
const parenRows = new Map([['q2', [{ g: 2, c: 1, n: 1, nm: '(이보람)' }, { g: 2, c: 1, n: 3, nm: '(정하늘)' }, { g: 1, c: 1, n: 2, nm: '(최다온)' }]]]);
const pm = P.sgbMismatches([{ id: 'q2', sheet: 'S' }], parenRows, ROSTER2, GONE);
check('괄호 이름 — 「(이보람)」 도 떠난 학생 이보람으로 맞춘다', pm.some(m => m.moved && m.nm === '(이보람)' && m.kind === '전출'), pm);
check('괄호 이름 — 떠난 학생 목록에 없어도 괄호면 학적 변동(정하늘)', pm.some(m => m.moved && m.nm === '(정하늘)'), pm);
check('괄호 이름이라도 명렬의 같은 자리 이름과 같으면 문제없음(최다온 1-1-2)', !pm.some(m => m.nm === '(최다온)'), pm);
{
  // 신고(선생님 2026-12-03 「왜 자퇴 칩이 안 뜨지」): 자퇴한 학생의 번호는 편성표에서 비었는데, 같은 학년 다른 반에 이름이 같은 학생이 있었다
  const twin = [...ROSTER2, { grade: 2, room: 9, num: 3, name: '이보람' }];
  check('학적 변동 — 떠난 학생 목록에 있고 그 번호가 편성표에서 비었으면, 같은 학년에 같은 이름(다른 학생)이 있어도 학적 변동',
    P.sgbMismatches(parsed.activities, parsed.actRows, twin, GONE).some(m => m.moved && m.nm === '이보람' && m.kind === '전출'));
  const now = P.sgbMovedNow(twin, GONE, { '2-1': [{ n: 1, nm: '이보람', k: 2 }, { n: 2, nm: '박지민', k: 1 }], '2-9': [{ n: 3, nm: '이보람', k: 1 }] });
  check('— 올린 뒤에 떠났어도 지금 명렬로 다시 본다(읽기 없이 시트 명단으로): 떠난 자리만, 같은 이름의 다른 학생은 아님',
    now.get('2-1-1|이보람')?.kind === '전출' && !now.has('2-9-3|이보람') && now.size === 1, [...now.keys()]);
  check('— 떠난 학생 목록이 없으면 아무것도 안 붙인다', P.sgbMovedNow(twin, [], { '2-1': [{ n: 1, nm: '이보람' }] }).size === 0);
}
check('명렬이 없으면 시트끼리 — 같은 학번에 적은 쪽 이름을 짚는다', selfOnly.length === 1 && selfOnly[0].nm === '나' && selfOnly[0].why === '시트마다 이름이 다름', selfOnly);

// ── 2-2. 원본 양식 뜨기 ──
console.log('\n[원본 양식]');
const ewb = new ExcelJS.Workbook();
await ewb.xlsx.readFile(FILE1);
const rform = P.sgbFormOf(ewb.getWorksheet(robot.sheet), robot, 'act');
check('머리 줄(5행)을 찾고 칸마다 쓰임을 안다 — 이름 없는 A열은 학번(값을 보고), 순번·학년·반·번호·성명·자기 평가서·기재 내용',
  rform.h === 5 && rform.roles.join() === ',key,seq,g,c,n,nm,s,b', rform.roles);
check('위쪽 병합(B1:D1, E1:F1)을 떠 둔다', rform.merges.includes('B1:D1') && rform.merges.includes('E1:F1'), rform.merges);
check('숨긴 A열은 숨긴 채로', rform.cols[1].hidden === true, rform.cols[1]);
check('열 너비', rform.cols[8].w === 81 && rform.cols[7].w === 50);
const hdrCell = rform.rows.find(r => r.r === 5).cells.find(c => c.c === 3);
check('머리줄 서식(파랑·흰 굵은 글씨) 그대로', hdrCell.s.fill.fgColor.argb === BLUE && hdrCell.s.font.bold === true, hdrCell);
check('위쪽 안내 칸 글자 — 병합된 나머지 칸에는 값을 안 옮긴다',
  rform.rows[0].cells.find(c => c.c === 2).t === '과학중점부' && !rform.rows[0].cells.some(c => (c.c === 3 || c.c === 4) && c.t));
check('본문 칸 서식에서 글꼴은 버린다(나눔고딕 14 를 안 옮긴다)', !rform.data[8].font && rform.data[8].border && rform.data[8].alignment.wrapText);
check('인쇄 방향 가로', rform.page.orientation === 'landscape');
const mform = P.sgbFormOf(ewb.getWorksheet(math.sheet), math, 'act');
{
  // 줄마다 서식(선생님 2026-12-02 「원자료처럼」) — 창체 일정의 소계 줄(9행 = 자료 5번째 줄)은 노랑·굵게·아래 굵은 선, 빈 줄 병합
  const sf = P.sgbFormOf(ewb.getWorksheet(sch.sheet), sch, 'sch');
  const st = k => sf.sp[+String(sf.rp[sf.rs[k]]).split(',')[0]];
  check('창체 일정 — 줄마다 서식을 뜬다(소계 줄 노랑 · 굵게 · 아래 굵은 선, 다른 줄은 아님)', st('5').fill?.fgColor?.argb === 'FFFFFF00' && st('5').font?.bold === true
    && st('5').border?.bottom?.style === 'medium' && !st('0').fill?.fgColor && !st('0').font?.bold, [st('5'), st('0')]);
  check('— 빈 줄도 줄 자리대로(1번 줄 = 5행) · 본문 병합(A5:D5)도 떠 둔다', sf.rs['1'] != null && sf.dm.includes('A5:D5'), [Object.keys(sf.rs), sf.dm]);
  check('— 같은 서식은 한 번만(칸 서식 · 줄 모양 목록) · Firestore 에 담을 수 있다', sf.sp.length < 12 && sf.rp.length < 6 && !nested(sf), [sf.sp.length, sf.rp.length]);
  const rf = P.sgbFormOf(ewb.getWorksheet(robot.sheet), robot, 'act');
  check('활동 시트 — 줄 서식은 학생 열쇠로(학년-반-번호#몇 번째), 글꼴 이름 · 크기는 버리고 굵기 · 글자색만(빨강 표시 칸)', rf.rs['1-1-1#0'] != null
    && rf.sp.filter(x => x.font).length === 1 && rf.sp.find(x => x.font).font.color?.argb === 'FFFF0000' && !rf.sp.find(x => x.font).font.name, Object.keys(rf.rs));
}
check('수학 — 학년반번호 칸은 key, b=k+n 은 빈 칸', mform.roles.join() === 'key,seq,g,c,n,nm,b,'.replace(/^/, ','), mform.roles);
check('창체 일정 — 칸마다 v{j}', P.sgbFormOf(ewb.getWorksheet(sch.sheet), sch, 'sch').roles.slice(1, 4).join() === 'v0,v1,v2');
check('Firestore 에 담을 수 있다(배열 안 배열 없음)', !nested(rform) && !nested(mform));
const plan = P.sgbExportPlan(P.sgbBuildDocs(parsed).meta,
  Object.fromEntries(parsed.activities.map(a => [a.id, parsed.actRows.get(a.id)])), { [robot.id]: rform, [math.id]: mform });
// 영역 차례(선생님 2026-12-02): 목차 · 창체 일정 · 봉사 · 자율 · 자율or진로 · 진로 · 동아리 · 개세특 · 행발 · 기타
check('영역 묶음 — 창체 일정 0 · 봉사(누) 1 · 자 2 · 자or진 3 · 진 4 · 동 5 · 개 6 · 행 7 · 꼬리표 없음 8',
  [['sch', []], ['act', ['누']], ['act', ['자']], ['act', ['자', '진']], ['act', ['진']], ['act', ['동']], ['act', ['개']], ['act', ['행']], ['act', []]]
    .map(([k, t]) => P.sgbXlGroup(k, t)).join() === '0,1,2,3,4,5,6,7,8');
{
  const orig = sheets().map(([n]) => n).filter(n => n.startsWith('<') && n !== '<자>메모');
  const g = plan.slice(1).map(x => x.grp);
  check('내려받기 — 목차가 맨 앞, 그다음 영역 차례(같은 영역 안은 원본 차례), 시트는 빠짐없이', plan.length === 8 && plan[0].name === '목차'
    && g.every((x, i) => !i || g[i - 1] <= x) && plan.slice(1).map(x => x.name).sort().join('|') === [...orig].sort().join('|')
    && plan.slice(1).every((x, i, A) => !i || A[i - 1].grp < x.grp || orig.indexOf(A[i - 1].name) < orig.indexOf(x.name)), plan.map(x => `${x.grp}:${x.name}`));
  const cs = new Map();
  check('— 시트 탭 색은 영역마다 하나(같은 영역은 같은 색, 다른 영역은 다른 색) · 목차는 짙은 회색',
    plan.slice(1).every(x => (cs.get(x.grp) ?? cs.set(x.grp, x.tab.argb).get(x.grp)) === x.tab.argb && x.tab.argb === P.SGB_XL_GROUPS[x.grp].c)
    && new Set(P.SGB_XL_GROUPS.map(x => x.c)).size === P.SGB_XL_GROUPS.length && plan[0].tab.argb === 'FF374151');
  {
    // 봉사활동 누가기록은 한 시트로(프로젝트 봉사만 따로, 봉사 아닌 누가기록은 그대로) — 선생님 2026-12-02
    const V = (id, sheet, title, area, extra) => ({ id, sheet, title, area, extra, tags: ['누'], dept: '창의교육부', count: 1 });
    const vm = { activities: [
      V('v1', '<누>창의(봉사)', '교과학습도우미', '봉사활동 누가기록', ['시작일자', '시간', '봉사활동내용', '봉사활동 명']),
      V('v2', '<누>교무(도서관 봉사)', '도서관 도우미', '봉사활동 누가기록', ['시간', '시작일자', '활동 내용']),
      V('v3', '<누>창의(프로젝트봉사활동)', '프로젝트 봉사', '봉사활동 누가기록', ['시작일자', '시간', '봉사활동내용']),
      V('v4', '<누>교무(독서 누가기록)', '독서 활동', '창의적 체험활동 누가기록', ['도서명'])], schedules: [] };
    const R = (g, c, n, nm, x) => ({ g, c, n, nm, x, i: 0 });
    const vp = P.sgbExportPlan(vm, { v1: [R(3, 2, 5, '박나래', ['2026.03.09.', '2', '교과학습도우미', ''])], v2: [R(1, 1, 1, '김가람', ['3', '2026.04.01.', '서가 정리'])],
      v3: [R(2, 1, 1, '이보람', ['2026.05.01.', '4', '하천 정화'])], v4: [R(1, 1, 2, '최다온', ['어린 왕자'])] }, {});
    const vn = vp.map(x => x.name), vs = vp.find(x => x.name === '<누>창의(봉사)');
    check('봉사 누가기록 — 봉사활동 시트 하나 + 프로젝트 봉사 하나(도서관 봉사는 봉사 시트로 합침), 독서 누가기록은 따로',
      vn.includes('<누>창의(봉사)') && vn.includes('<누>창의(프로젝트봉사활동)') && !vn.includes('<누>교무(도서관 봉사)') && vn.includes('<누>교무(독서 누가기록)') && vs.rows.length === 2, vn);
    const r2 = vs.rows[1].join('|');
    check('— 합친 줄은 같은 뜻의 칸으로 옮긴다(시작일자 · 시간 · 활동 내용 → 봉사활동내용), 어느 활동인지 「봉사활동 명」 칸에',
      r2.includes('|1|1|1|김가람|2026.04.01.|3|서가 정리|도서관 도우미'), vs.rows);
    check('— 목차에는 활동마다 줄이 남고, 합친 활동의 시트 이름은 봉사 시트', vp[0].rows.some(r => r.includes('도서관 도우미') && r.includes('<누>창의(봉사)')), vp[0].rows);
  }
  check('— 목차 「구분」 은 영역 이름(창체 일정 · 봉사(누가기록) · 자율 또는 진로 …)', plan[0].rows.every((r, i) => r[1] === P.SGB_XL_GROUPS[plan[i + 1].grp].t), plan[0].rows.map(r => r[1]));
}
const rp2 = plan.find(x => x.name === robot.sheet);
check('로봇 시트 — 원본 칸 차례대로 값(순번 1, 학년반번호 칸 없음, 기재 내용 H열)',
  rp2.styled && rp2.rows[0][2] === 1 && rp2.rows[0][3] === 1 && rp2.rows[0][6] === '김가람' && rp2.rows[0][8].startsWith('로봇 코딩'), rp2.rows[0]);
check('수학 시트 — 학년반번호 칸에 10101', plan.find(x => x.name === math.sheet).rows[0][1] === '10101');
check('원본 줄 높이 — 로봇 첫 줄 120, 둘째 줄은 잴 것', rp2.heights[0] === 120 && rp2.heights[1] == null, rp2.heights);
check('탭 색을 떠 둔다', rform.tab?.argb === 'FFFFFF00', rform.tab);
check('줄 차례는 원본 시트 차례 — 봉사는 3학년 줄이 먼저', plan.find(x => x.name === vol.sheet).rows[0].includes('박나래'));
check('양식 없는 시트는 단순한 틀(파란 머리줄)', !plan.find(x => x.name === vol.sheet).styled
  && plan.find(x => x.name === vol.sheet).form.rows.at(-1).cells[0].s.fill.fgColor.argb === BLUE);
const lng = '가'.repeat(200);
check('줄 높이 — 긴 문안은 여러 줄 높이, 엑셀 한도 409 를 안 넘는다',
  P.sgbRowHeight(rform, ['', '', 1, 1, 1, 1, '김', '', lng]) > 40 && P.sgbRowHeight(rform, ['', '', 1, 1, 1, 1, '김', '', lng.repeat(20)]) === 409);
check('줄 높이 — 숨긴 열 글자는 안 센다(한 줄 높이 그대로)', P.sgbRowHeight(rform, [lng.repeat(5), '', 1]) === P.sgbRowHeight(rform, ['', '', 1]));

// ── 2-3. 양식이 조금 달라도 머리 칸을 알아본다 ──
// 부서마다 안내 줄을 더 넣거나, 칸 이름을 다르게 쓰거나, 머리를 두 줄로 병합해 낸다. 행·열 자리가 아니라
// 칸 이름으로 찾으니 자리는 상관없다. 그런데 이름이 다르면 조용히 '기타 칸' 이 되고(기재 문안 복사가 안 됨),
// 두 줄 머리는 병합된 칸 이름이 위 줄에만 있어 아래 줄에서 이름 없는 칸으로 버려졌다(문안이 통째로 사라짐).
// 엑셀은 ExcelJS 로 병합까지 만들어 앱과 똑같이 SheetJS 로 읽는다 — 병합 칸이 실제로 어떻게 읽히는지 그대로.
console.log('\n[양식 변형 — 머리 칸 자동 인식]');
const putRows = (ws, aoa) => aoa.forEach((row, i) => row.forEach((v, j) => { if (v != null) ws.getRow(i + 1).getCell(j + 1).value = v; }));
async function varBook(fname, build) {
  const wb = new ExcelJS.Workbook();
  build(wb);
  const f = path.join(TMP, fname);
  await wb.xlsx.writeFile(f);
  const ew = new ExcelJS.Workbook();
  await ew.xlsx.readFile(f);
  return { p: P.sgbParseBook(P.sgbBookToSheets(XLSX, XLSX.read(fs.readFileSync(f), { type: 'buffer' }))), ew };
}
const itemOf = (p, g, c, n) => p.students.find(s => s.g === g && s.c === c && s.n === n)?.items?.[0];
{
  const { p, ew } = await varBook('v-long.xlsx', wb => {
    const aoa = [['교무부', null, '⊙ 활  동  명:', null, '긴 안내 활동']];
    for (let k = 0; k < 28; k++) aoa.push([null, null, null, null, `안내 ${k + 1}번째 줄`]);
    aoa.push(['학년', '반', '번호', '성명', '기재 내용']);               // 30번째 줄
    aoa.push([1, 2, 3, '김가람', '긴 안내 아래의 문안.']);
    putRows(wb.addWorksheet('<자>교무(긴 안내)'), aoa);
  });
  const a = p.activities[0];
  check('안내 줄이 늘어 머리가 30번째 줄이어도 찾는다', a?.body === '기재 내용' && a.count === 1 && !p.skipped.length, [a, p.skipped]);
  check('— 양식 뜨기도 30번째 줄을 머리로', a && P.sgbFormOf(ew.getWorksheet(a.sheet), a, 'act')?.h === 30);
}
{
  const { p } = await varBook('v-order.xlsx', wb => putRows(wb.addWorksheet('<자>교무(칸 차례)'), [
    [null, '⊙ 활  동  명:', null, '칸 차례를 바꾼 활동'],
    ['기재 내용', '성명', '번호', '반', '학년'],
    ['뒤섞인 칸의 문안.', '박나래', 5, 2, 3],
  ]));
  const it = itemOf(p, 3, 2, 5);
  check('칸 차례가 바뀌어도 이름으로 찾는다(학년·반·번호·성명·기재 내용)',
    p.activities[0]?.body === '기재 내용' && it?.b === '뒤섞인 칸의 문안.' && p.students[0]?.nm === '박나래', [p.activities[0], it]);
}
{
  const { p, ew } = await varBook('v-words.xlsx', wb => {
    putRows(wb.addWorksheet('<자>교무(다른 낱말)'), [
      [null, '⊙ 활  동  명:', null, '낱말이 다른 머리'],
      ['학년', '학급', '출석번호', '학생명', '기재 내용'],
      [2, 1, 4, '최다온', '다른 낱말 머리의 문안.'],
    ]);
    putRows(wb.addWorksheet('<자>교무(괄호 머리)'), [
      [null, '⊙ 활  동  명:', null, '괄호가 붙은 머리'],
      ['학년', '반(학급)', '번호 (출석)', '성명(한글)', '기재 내용(500자 이내)'],
      [1, 3, 7, '이보람', '괄호 붙은 머리의 문안.'],
    ]);
  });
  const [w, b] = p.activities;
  check('반 = 학급, 번호 = 출석번호, 성명 = 학생명', w?.count === 1 && !w.extra.length && itemOf(p, 2, 1, 4)?.b === '다른 낱말 머리의 문안.'
    && p.students.find(s => s.g === 2)?.nm === '최다온', [w, p.students]);
  check('머리 이름의 괄호 속은 덧붙임으로 본다(반(학급)·번호 (출석)·성명(한글)·기재 내용(500자 이내))',
    b?.count === 1 && !b.extra.length && b.body === '기재 내용(500자 이내)' && p.students.find(s => s.g === 1)?.nm === '이보람', b);
  const wf = w && P.sgbFormOf(ew.getWorksheet(w.sheet), w, 'act');
  check('— 양식 뜨기·내려받기도 같은 칸으로(학급 → 반, 학생명 → 성명)', wf?.roles.join() === ',g,c,n,nm,b', wf?.roles);
}
{
  const { p } = await varBook('v-body.xlsx', wb => {
    putRows(wb.addWorksheet('<개>국어(세부능력)'), [
      [null, '⊙ 활  동  명:', null, '세특'],
      ['학년', '반', '번호', '성명', '활동 소감문', '세부능력 및 특기사항'],
      [1, 1, 5, '김가람', '소감을 적음.', '세특 문안.'],
    ]);
    putRows(wb.addWorksheet('<자>교무(기재 문안)'), [
      [null, '⊙ 활  동  명:', null, '문안'],
      ['학년', '반', '번호', '성명', '자기평가', '기재 문안'],
      [1, 1, 6, '박나래', '스스로 평가함.', '기재 문안 칸의 글.'],
    ]);
    putRows(wb.addWorksheet('<누>봉사(내용 칸)'), [
      [null, '⊙ 활  동  명:', null, '봉사'],
      ['학년', '반', '번호', '성명', '봉사활동내용', '활동 내용'],
      [1, 1, 7, '최다온', '헌혈', '헌혈에 참여'],
    ]);
  });
  const [se, mu, bo] = p.activities;
  check("기재 문안 = '세부능력 및 특기사항', 학생 글 = '활동 소감문'", se?.body === '세부능력 및 특기사항' && se.self === '활동 소감문', se);
  check("기재 문안 = '기재 문안', 학생 글 = '자기평가'", mu?.body === '기재 문안' && mu.self === '자기평가', mu);
  check("'내용' 만으로는 기재 문안이 아니다(봉사활동내용·활동 내용은 기타 칸 그대로)", bo?.body === '' && bo.extra.join() === '봉사활동내용,활동 내용', bo);
}
{
  const { p } = await varBook('v-info.xlsx', wb => putRows(wb.addWorksheet('<진>과학(안내 낱말)'), [
    ['과학부', null, '⊙ 활동 이름:', null, '안내 낱말이 다른 활동'],
    [null, null, '⊙ 기재 영역:', null, '진로활동 특기사항'],
    [null, null, '⊙ 입력 위치:', null, '[학생생활]-[창의적체험활동]'],
    [null, null, '⊙ 주의 사항(필독):', null, '최종 확인은 담임'],
    ['학년', '반', '번호', '성명', '기재 내용'],
    [1, 1, 1, '김가람', '안내 낱말이 다른 시트.'],
  ]));
  const a = p.activities[0];
  check('⊙ 안내 칸 — 활동 이름 → 활동명, 기재 영역 → 입력 영역, 입력 위치 → 입력 경로, 주의 사항(필독) → 유의 사항',
    a?.title === '안내 낱말이 다른 활동' && a.area === '진로활동 특기사항' && a.path.includes('창의적체험활동')
    && a.note === '최종 확인은 담임' && a.dept === '과학부', a);
}
{
  // 묶음 머리: '학적' 이 학년·반·번호·성명 위에 병합, '기재 내용' 은 두 줄에 걸쳐 세로 병합(값은 위 줄에만)
  const { p, ew } = await varBook('v-group.xlsx', wb => {
    const ws = wb.addWorksheet('<자>교무(묶음 머리)');
    putRows(ws, [
      ['교무부', null, '⊙ 활  동  명:', null, '두 줄 머리'],
      ['학적', null, null, null, '기재 내용'],
      ['학년', '반', '번호', '성명', null],
      [1, 1, 2, '박나래', '세로로 병합된 기재 내용 칸의 문안.'],
    ]);
    ws.mergeCells('A2:D2'); ws.mergeCells('E2:E3');
  });
  const a = p.activities[0];
  check('두 줄 머리(위에 묶음 이름, 세로 병합) — 기재 내용 칸을 잃지 않는다',
    a?.body === '기재 내용' && itemOf(p, 1, 1, 2)?.b === '세로로 병합된 기재 내용 칸의 문안.', [a, p.students]);
  const f = a && P.sgbFormOf(ew.getWorksheet(a.sheet), a, 'act');
  check('— 양식 뜨기: 머리는 3번째 줄, 병합된 E열은 기재 문안', f?.h === 3 && f.roles[5] === 'b', f && [f.h, f.roles]);
  const pl = f && P.sgbExportPlan(P.sgbBuildDocs(p).meta, { [a.id]: p.actRows.get(a.id) }, { [a.id]: f }).find(x => x.name === a.sheet);
  check('— 내려받기: 문안이 원래 칸(E열)에', pl?.rows?.[0]?.[5] === '세로로 병합된 기재 내용 칸의 문안.', pl?.rows?.[0]);
}
{
  // 갈래 머리: '활동 정보' 가 두 칸에 병합되고 그 아래 줄에 '장소'·'시간'(학년·반·번호는 세로 병합)
  const { p, ew } = await varBook('v-sub.xlsx', wb => {
    const ws = wb.addWorksheet('<누>봉사(갈래 머리)');
    putRows(ws, [
      ['봉사부', null, '⊙ 활  동  명:', null, '갈래 머리'],
      ['학년', '반', '번호', '성명', '기재 내용', '활동 정보', null],
      [null, null, null, null, null, '장소', '시간'],
      [2, 3, 4, '이보람', '갈래 머리 아래 문안.', '시민회관', 3],
    ]);
    for (const c of 'ABCDE') ws.mergeCells(`${c}2:${c}3`);
    ws.mergeCells('F2:G2');
  });
  const a = p.activities[0];
  check("두 줄 머리(아래에 갈래 이름) — '장소'·'시간' 칸을 잃지 않는다",
    a?.extra.join() === '장소,시간' && itemOf(p, 2, 3, 4)?.x?.join() === '시민회관,3', [a, itemOf(p, 2, 3, 4)]);
  const f = a && P.sgbFormOf(ew.getWorksheet(a.sheet), a, 'act');
  check('— 양식 뜨기: 머리는 갈래 줄(3번째), 장소·시간은 기타 칸', f?.h === 3 && f.roles[6] === 'x0' && f.roles[7] === 'x1', f && [f.h, f.roles]);
}
{
  // 기재 문안 낱말이 넓어진 만큼, 여러 칸이 맞으면 센 이름을 고른다(왼쪽부터 고르면 메모 칸을 문안으로 집는다)
  const { p } = await varBook('v-rank.xlsx', wb => putRows(wb.addWorksheet('<진>진로(두 후보)'), [
    [null, '⊙ 활  동  명:', null, '후보가 둘'],
    ['학년', '반', '번호', '성명', '진로 특기사항 메모', '기재 내용'],
    [1, 2, 1, '박나래', '메모일 뿐', '진짜 문안.'],
  ]));
  const a = p.activities[0];
  check("기재 문안 후보가 둘이면 센 이름(기재 내용) — '진로 특기사항 메모' 는 기타 칸",
    a?.body === '기재 내용' && a.extra.join() === '진로 특기사항 메모' && itemOf(p, 1, 2, 1)?.b === '진짜 문안.', a);
}
{
  // 잘못 알아보지 않는가 — 머리 바로 위·아래의 메모·예시 줄은 칸 이름이 아니다
  const { p } = await varBook('v-memo.xlsx', wb => {
    putRows(wb.addWorksheet('<자>교무(위 메모)'), [
      ['교무부', null, '⊙ 활  동  명:', null, '메모 위 머리'],
      [null, null, null, null, null, '※ 500자 이내'],          // 이름 없는 칸 위에만 메모 한 칸
      ['학년', '반', '번호', '성명', '기재 내용', null],
      [1, 1, 3, '최다온', '메모가 있어도 칸 이름은 그대로.', null],
    ]);
    putRows(wb.addWorksheet('<자>교무(예시 줄)'), [
      ['교무부', null, '⊙ 활  동  명:', null, '예시 줄'],
      ['학년', '반', '번호', '성명', '직책', '기재 내용'],
      ['예시', null, null, '홍길동', '반장', '이렇게 씁니다.'],    // 머리 아래 예시 줄 — 갈래 이름 줄이 아니다
      [1, 1, 4, '김가람', '부반장', '예시 아래의 진짜 문안.'],
    ]);
  });
  const [m, e] = p.activities;
  check('머리 바로 위 메모 한 칸을 칸 이름으로 착각하지 않는다', m?.body === '기재 내용' && !m.extra.length, m);
  check("머리 바로 아래 예시 줄을 갈래 이름으로 착각하지 않는다('직책' 이 예시의 '반장' 으로 안 바뀜, 예시 줄은 학생이 아니라 빠짐)",
    e?.body === '기재 내용' && e.extra.join() === '직책' && e.count === 1 && itemOf(p, 1, 1, 4)?.b === '예시 아래의 진짜 문안.', e);
}

// ── 2-3b. 다시 올릴 때 짝짓기 — 차수 없이 ──
// 부서가 시트를 하나씩 바로 올린다. 예전 합본은 시트 이름 끝에 배포 차수(-2차-3차(수정))를 붙였고 앞으로는
// 안 붙인다 — 붙든 안 붙든, 꼬리표를 고쳐 냈든 같은 활동이어야 겹치지 않는다. 괄호 안 차수는 활동 회차라 다르다.
console.log('\n[꼬리표 없는 시트 · <행>]');
// 부서가 직접 올리니 꼬리표를 빼먹을 수 있다 — ⊙ 입력 영역 칸으로 영역을 알아낸다. 받을 때는 꼬리표를 붙여서(선생님 요청 2026-10-28)
{
  const cases = [['자율활동 특기사항 or 진로활동 특기사항', '자,진'], ['자율·자치활동 특기사항', '자'], ['진로활동 특기사항', '진'],
    ['봉사활동 누가기록', '누'], ['개인별 세부능력 및 특기사항', '개'], ['과목별 세부능력 및 특기사항', '개'],
    ['행동특성 및 종합의견', '행'], ['', ''], ['동아리활동 특기사항', '동'], ['창의적 체험활동', '']];
  const got = cases.map(([a]) => P.sgbAreaTags(a).join());
  check('입력 영역 칸 → 꼬리표(자율·진로·누가기록·개인별·행특·동아리, 모르면 없음)', cases.every(([, t], i) => got[i] === t), got);
  const head = (title, area) => [['담임', null, '⊙ 활  동  명:', null, title], [null, null, '⊙ 입력 영역:', null, area], ['학년', '반', '번호', '성명', '기재 내용']];
  const { p } = await varBook('v-notag.xlsx', wb => {
    putRows(wb.addWorksheet('교무(꼬리표 없음)'), [...head('꼬리표 없는 활동', '자율활동 특기사항 or 진로활동 특기사항'), [1, 1, 1, '김가람', '꼬리표 없이 낸 문안.']]);
    putRows(wb.addWorksheet('담임(행발)'), [...head('행동발달', '행동특성 및 종합의견'), [1, 1, 2, '박나래', '행특 문안.']]);
    putRows(wb.addWorksheet('<행>담임(행특 둘)'), [...head('행특 둘', '행동특성 및 종합의견'), [1, 1, 1, '김가람', '꼬리표 있는 행특.']]);
    putRows(wb.addWorksheet('교무(영역 모름)'), [...head('알 수 없는 영역', '창의적 체험활동'), [1, 1, 1, '김가람', '모름.']]);
    putRows(wb.addWorksheet('메모'), [['그냥 메모'], ['학년', '반', '번호', '성명', '기재 내용'], [1, 1, 1, '김가람', '메모.']]);
    const big = wb.addWorksheet('개인별 조회(큰 시트)');
    for (let r = 1; r <= 3000; r++) big.getRow(r).getCell(1).value = r;
  });
  const by = s => p.activities.find(a => a.sheet === s);
  const why = s => p.skipped.find(x => x.name === s)?.why || '';
  const a1 = by('교무(꼬리표 없음)'), a2 = by('담임(행발)'), a3 = by('<행>담임(행특 둘)');
  check('꼬리표 없어도 ⊙ 입력 영역으로 읽는다 — 자율·진로, 문안까지', a1?.tags.join() === '자,진' && a1.tagGuess === true
    && p.actRows.get(a1.id)?.[0]?.b === '꼬리표 없이 낸 문안.', a1);
  check('꼬리표 없는 행특 시트 → <행>', a2?.tags.join() === '행' && a2.tagGuess === true, a2);
  check('<행> 꼬리표도 알아본다(짐작 아님)', a3?.tags.join() === '행' && !a3.tagGuess, a3);
  check('입력 영역으로도 모르면 건너뛰고 까닭을 알린다', !by('교무(영역 모름)') && why('교무(영역 모름)').includes('입력 영역'), p.skipped);
  check('⊙ 안내 칸도 꼬리표도 없는 시트는 전처럼 건너뜀', !by('메모') && why('메모').includes('꼬리표'), p.skipped);
  const sh = P.sgbBookToSheets(XLSX, XLSX.read(fs.readFileSync(path.join(TMP, 'v-notag.xlsx')), { type: 'buffer' }));
  check('꼬리표 없는 큰 시트는 위쪽만 보고 ⊙ 가 없으면 통째로 읽지 않는다', sh.find(x => x.name === '개인별 조회(큰 시트)').rows.length === 0
    && sh.find(x => x.name === '교무(꼬리표 없음)').rows.length >= 4);
  const names = P.sgbExportPlan(P.sgbBuildDocs(p).meta, Object.fromEntries([a1, a2, a3].map(a => [a.id, p.actRows.get(a.id)])), {}).map(x => x.name);
  check('엑셀로 받을 때는 꼬리표를 붙여서(<자or진>·<행>), 원래 붙은 것은 그대로', names.includes('<자or진>교무(꼬리표 없음)') && names.includes('<행>담임(행발)')
    && names.includes('<행>담임(행특 둘)'), names);
}

// 선생님이 만든 새 양식(2026-10-28) — 학생 표는 B~H, 빈 열(I~Z) 너머 숨긴 AA·AB 에 입력 영역 ↔ 입력 경로 참고 표
// (G2 드롭다운, G3 = VLOOKUP). 참고 표가 머리 줄·학생 줄과 같은 줄에 걸쳐 있어도 기타 칸에 섞이면 안 된다
console.log('\n[새 양식 — 숨긴 참고 표 · 양식 그대로인 이름 · 동아리]');
const AREA_LIST = [['자율활동 특기사항', '[학생생활]-[자율]'], ['진로활동 특기사항', '[학생생활]-[진로]'], ['자율활동 특기사항 or 진로활동 특기사항', '[학생생활]-[자율 or 진로]'],
  ['개인별 세부능력 및 특기사항', '[성적]-[세특]'], ['행동특성 및 종합의견', '[학생부]-[행특]'], ['동아리활동 특기사항', '[학생생활]-[동아리]']];
function newForm(ws, { dept = '○○○○부', title, area, students }){
  const AA = 27;
  putRows(ws, [[null, dept, null, null, '⊙ 활  동  명:', null, title], [null, null, null, null, '⊙ 입력 영역:', null, area],
    [null, null, null, null, '⊙ 입력 경로:', null, AREA_LIST.find(x => x[0] === area)?.[1] || ''],
    [null, '순번', '학년', '반', '번호', '성명', '직책', '기재 내용'],
    ...students.map((st, i) => [null, i + 1, ...st])]);
  AREA_LIST.forEach(([a, p], i) => { ws.getRow(i + 2).getCell(AA).value = a; ws.getRow(i + 2).getCell(AA + 1).value = p; });
  ws.getColumn(AA).hidden = true; ws.getColumn(AA + 1).hidden = true;
}
{
  const { p } = await varBook('v-newform.xlsx', wb => {
    newForm(wb.addWorksheet('부서○○(활동명○○)'), { dept: '학생부', title: '학생회 임원', area: '자율활동 특기사항',
      students: [[1, 1, 1, '김가람', '회장', '학생회장으로 활동함.'], [1, 1, 2, '박나래', '부회장', '부회장으로 활동함.'], [2, 1, 1, '최다온', '총무', '총무로 활동함.'], [2, 1, 2, '이보람', '서기', '서기로 활동함.']] });
    newForm(wb.addWorksheet('부서○○(활동명○○○○)'), { title: '리더십 캠프', area: '동아리활동 특기사항', students: [[1, 1, 1, '김가람', null, '캠프에 참여함.']] });
  });
  const a = p.activities.find(x => x.title === '학생회 임원'), b = p.activities.find(x => x.title === '리더십 캠프');
  check('숨긴 참고 표(빈 열 너머 AA·AB)는 학생 표가 아니다 — 기타 칸은 직책만', a?.extra.join() === '직책', a?.extra);
  check('— 학생 줄에 참고 표 값이 섞이지 않는다', (p.actRows.get(a?.id) || []).every(r => (r.x || []).length === 1 && !(r.x || []).some(v => /특기사항|\[/.test(v))),
    (p.actRows.get(a?.id) || []).map(r => r.x));
  check('— 입력 영역·경로는 드롭다운 칸 값으로, 꼬리표는 입력 영역으로(자율)', a?.area === '자율활동 특기사항' && a.path === '[학생생활]-[자율]' && a.tags.join() === '자', a);
  check('동아리활동 특기사항 → <동>', b?.tags.join() === '동', b);
  check('시트 이름이 양식 그대로(○○)여도 활동은 부서·활동명으로 구별 — 두 시트가 다른 활동', a && b && a.id !== b.id && a.key !== b.key, [a?.key, b?.key]);
  check('— 부서 칸을 채웠으면 부서(활동명), 부서도 양식 그대로면 활동명만', a?.label === '학생부(학생회 임원)' && b?.label === '리더십 캠프' && !b.dept, [a?.label, b?.label, b?.dept]);
  // 다른 부서가 같은 양식 이름으로 낸 다른 활동 — 앞 것을 덮으면 안 된다
  const { p: p2 } = await varBook('v-newform2.xlsx', wb => newForm(wb.addWorksheet('부서○○(활동명○○)'), { dept: '진로부', title: '진로 박람회', area: '진로활동 특기사항', students: [[1, 1, 1, '김가람', null, '박람회.']] }));
  const cmp = P.sgbCompare(P.sgbBuildDocs(p).meta, p2);
  check('— 다른 부서가 같은 양식 이름으로 올려도 「새로 추가」(앞 것을 덮지 않는다)', cmp.added.length === 1 && !cmp.changed.length, { added: cmp.added.length, changed: cmp.changed.length });
  const names = P.sgbExportPlan(P.sgbBuildDocs(p).meta, Object.fromEntries(p.activities.map(x => [x.id, p.actRows.get(x.id)])), {}).map(x => x.name);
  check('— 엑셀로 받을 때 시트 이름은 꼬리표 + 부서(활동명)', names.includes('<자>학생부(학생회 임원)') && names.includes('<동>리더십 캠프'), names);
}

console.log('\n[나이스 바이트]');
// 나이스는 바이트로 센다 — 한글 3, 영문·숫자·공백·문장부호 1, 줄바꿈(엔터) 1(선생님이 나이스에서 확인 2026-10-29 — 처음엔 2 로 셌다)
check('바이트 — 한글 3 · 영문/숫자/공백 1 · 줄바꿈(엔터) 1', P.sgbNeisBytes('가a 1\n나') === 3 + 1 + 1 + 1 + 1 + 3 && P.sgbNeisBytes('') === 0
  && P.sgbNeisBytes('가\r\n나') === 7 && P.sgbNeisBytes('가\r나') === 7 && P.sgbNeisBytes('\n\n') === 2, [P.sgbNeisBytes('가a 1\n나'), P.sgbNeisBytes('가\r\n나')]);
// 맞춤법 — 검사기에서 고친 글을 붙여 넣으면 바뀐 곳을 글자 단위로(선생님 요청 2026-10-28). 지어낸 문장
{
  const D = (a, b) => P.sgbDiff(a, b).map(([op, s]) => op === 0 ? s : op < 0 ? `[-${s}]` : `[+${s}]`).join('');
  check('비교 — 띄어쓰기만 바뀐 곳은 그 자리만(할∨수∨있다)', D('할수있다', '할 수 있다') === '할[+ ]수[+ ]있다', D('할수있다', '할 수 있다'));
  check('— 글자가 바뀐 곳(되서 → 돼서), 붙여 쓴 곳(로봇 코딩 → 로봇코딩)', D('되서 좋았다', '돼서 좋았다') === '[-되][+돼]서 좋았다'
    && D('로봇 코딩 캠프에서 익힘.', '로봇코딩 캠프에서 익혔음.') === '로봇[- ]코딩 캠프에서 익[-힘][+혔음].', [D('되서 좋았다', '돼서 좋았다'), D('로봇 코딩 캠프에서 익힘.', '로봇코딩 캠프에서 익혔음.')]);
  check('— 바뀐 덩어리 사이에 낀 한 글자는 묶는다, 같으면 그대로, 빈 글에서', D('가나다', '마나바') === '[-가나다][+마나바]' && D('같음', '같음') === '같음'
    && D('', '새 글') === '[+새 글]', [D('가나다', '마나바'), D('같음', '같음'), D('', '새 글')]);
}
// 보조자료 문안이 작성 글에 들어갔나 — 「→ 자율」 이 아니라 복사해 붙여 넣고 고쳐도 알아본다(선생님 질문 2026-10-29). 지어낸 문장
{
  const SRC = "학급 자치회의에서 '함께 쓰는 교실' 규칙 만들기를 제안하여 친구들의 의견을 모으고 실천 방안을 정리함. 환경 정화 활동에서 분리배출 안내문을 직접 만들어 게시하고, 한 달 동안의 실천 결과를 그래프로 나타내 학급에 공유함.";
  const U = d => +P.sgbUsed(SRC, d).toFixed(2);
  const light = "학급 자치회의에서 '함께 쓰는 교실' 규칙을 제안하고 친구들의 의견을 모아 실천 방안을 정리하였음. 환경 정화 활동에서는 분리배출 안내문을 만들어 게시하고, 한 달간의 실천 결과를 그래프로 정리해 학급에 공유함.";
  const half = "학급 자치회의에서 '함께 쓰는 교실' 규칙 만들기를 제안하여 친구들의 의견을 모으고 실천 방안을 정리함. 체육대회에서 응원 도구를 만듦.";
  check('들어갔나 — 그대로 1 · 앞뒤에 다른 글이 붙어도 1 · 낱말 몇 개를 고쳐도 1', U(SRC) === 1 && U('독서 토론에 참여함. ' + SRC + ' 학기 말에 소감문을 씀.') === 1 && U(light) === 1, [U(SRC), U(light)]);
  check('— 한 문장만 넣으면 절반쯤(일부) · 요약해 다시 쓰면 0 · 다른 글 0 · 빈 글 0', U(half) > .3 && U(half) < .7 && U('자치회의에서 학급 규칙을 제안하고 분리배출 캠페인을 이끎.') === 0
    && U('진로 탐색 주간에 데이터 과학 직업인의 인터뷰를 찾아보며 필요한 역량을 정리함.') === 0 && U('') === 0 && P.sgbUsed('', SRC) === 0, [U(half)]);
  check('— 짧은 문안(한 문장 4자)은 통째로 — 다른 강연은 아니다', P.sgbUsed('첫 강연.', '첫 강연. 둘째 강연.') === 1 && P.sgbUsed('첫 강연.', '둘째 강연.') === 0);
}
// 진로는 2026학년도부터 500자(1500바이트)로 줄었다(선생님 알림 2026-10-28)
check('한도 — 영역 하나일 때만(자율·동아리·진로·개인별·행특 모두 1500), 둘 중 고름·누가기록은 없음',
  P.sgbNeisLimit(['자']) === 1500 && P.sgbNeisLimit(['동']) === 1500 && P.sgbNeisLimit(['진']) === 1500 && P.sgbNeisLimit(['개']) === 1500
  && P.sgbNeisLimit(['행']) === 1500 && P.sgbNeisLimit(['자', '진']) === null && P.sgbNeisLimit(['누']) === null);

console.log('\n[짝짓기 — 차수 없이]');
{
  const K = P.sgbActKey;
  const pairs = [
    ['<자>생활(학급 임원)-2차', '생활(학급임원)'],
    ['<자or진>생활(학급 임원)-2차-3차(수정)', '생활(학급임원)'],
    ['<자>생활(학급 임원)', '생활(학급임원)'],
    ['<자>생활(학급 임원)_3차', '생활(학급임원)'],
    ['<자>수학과(강연(1차))-3차', '수학과(강연(1차))'],
    ['<자>수학과(강연(2차))-3차', '수학과(강연(2차))'],
    ['<자or진>수학과(수학대중화강연 1,2차)-1차', '수학과(수학대중화강연1,2차)'],
    ['<개>연구부(수업량유연화)-2차-3차(수정)', '연구부(수업량유연화)'],
  ];
  const bad = pairs.filter(([n, k]) => K(n) !== k).map(([n, k]) => [n, K(n), k]);
  check('활동 열쇠 — 꼬리표·끝의 배포 차수·(수정)은 떼고, 괄호 안 회차는 남긴다', !bad.length, bad);

  const A = (sheet, title, hash, extra = {}) => ({ id: 'a' + sheet, sheet, title, hash, ...extra });
  const meta = { activities: [
    A('<자>생활(학급 임원)-2차', '학급 임원', 'h1', { by: 'old@x', since: 'S0', upd: 'U0' }),
    A('<자>수학과(강연(1차))-2차', '강연 1차', 'h2'),
    A('<자>수학과(강연(2차))-2차', '강연 2차', 'h3', { by: 'b@x', since: 'S3', upd: 'U3' }),
  ], schedules: [] };
  const cur = { activities: [
    A('<자or진>생활(학급 임원)', '학급 임원', 'h1b'),       // 차수 없이 + 꼬리표 고쳐 냄 + 내용 바뀜
    A('<자>수학과(강연(1차))', '강연 1차', 'h2b'),
    A('<자>수학과(강연(2차))-3차', '강연 2차', 'h3'),          // 내용 그대로, 이름만 차수 바뀜
  ], schedules: [] };
  const c = P.sgbCompare(meta, cur);
  check('차수 없이 내도·꼬리표를 고쳐 내도 같은 활동 — 「바뀜」 으로 짝(새로 추가·빠짐 없음)',
    c.changed.length === 2 && c.same.length === 1 && !c.added.length && !c.missing.length
    && c.changed.find(x => x.cur.sheet.includes('학급 임원'))?.old.sheet === '<자>생활(학급 임원)-2차', c);
  check('괄호 안 회차가 다르면 다른 활동 — 강연(1차)·강연(2차) 각자 짝',
    c.changed.find(x => x.cur.sheet.includes('강연(1차)'))?.old.title === '강연 1차' && c.same[0]?.old.title === '강연 2차');

  const now = '2026-10-28T09:00:00.000Z';
  P.sgbStamp(c, 'me@x', now);
  const off = c.changed.find(x => x.cur.sheet.includes('학급 임원')).cur;
  const lec = c.changed.find(x => x.cur.sheet.includes('강연(1차)')).cur;
  check('올린 사람·날짜 — 바뀐 것은 처음 날짜를 두고 바뀐 날짜·올린 사람만 새로', off.since === 'S0' && off.upd === now && off.by === 'me@x', off);
  check('— 예전 기록에 날짜가 없으면 칸을 아예 안 만든다(Firestore 는 undefined 를 못 담는다)', !('since' in lec) && lec.upd === now, lec);
  check('— 그대로인 것은 옛 기록 그대로', c.same[0].cur.by === 'b@x' && c.same[0].cur.since === 'S3' && c.same[0].cur.upd === 'U3', c.same[0].cur);
  const c2 = P.sgbCompare({ activities: [], schedules: [] }, { activities: [A('<자>새 활동', '새 활동', 'n')], schedules: [] });
  P.sgbStamp(c2, 'me@x', now);
  check('— 새로 들어온 것은 처음 날짜 = 바뀐 날짜 = 지금(「추가」)', c2.added[0].cur.since === now && c2.added[0].cur.upd === now);

  const c3 = P.sgbCompare({ activities: [A('<자>교무(강연)-1차', '강연', 'k1')], schedules: [] },
    { activities: [A('<자>교무(강연)-1차', '강연', 'k1'), A('<자>교무(강연)-2차', '강연', 'k2')], schedules: [] });
  check('이 파일 안에서 차수를 떼면 같아지는 시트 — 하나로 묶지 않고 알린다(clash)',
    c3.clash.length === 1 && c3.clash[0].sheets.length === 2, c3.clash);
  check('— 시트 이름이 같은 예전 것과는 짝, 다른 하나는 새로 추가', c3.same.length === 1 && c3.same[0].cur.sheet === '<자>교무(강연)-1차'
    && c3.added.length === 1 && c3.added[0].cur.sheet === '<자>교무(강연)-2차' && !c3.missing.length, c3);

  const c4 = P.sgbCompare({ activities: [A('<자>생활(학급 임원)-2차', '학급 임원', 'h1'), A('<자>교무(독서)', '독서', 'r')], schedules: [] },
    { activities: [A('<자>생활(반 임원)', '학급 임원', 'x'), A('<자>교무(토론)', '토론', 'y')], schedules: [] });
  const look = P.sgbLookalikes(c4);
  check('이름을 바꿔 낸 새 판 짐작 — ⊙ 활동명이 짝 없는 기존 활동과 같으면(학급 임원), 아니면 짐작 안 함(토론)',
    look.length === 1 && look[0].cur.sheet === '<자>생활(반 임원)' && look[0].old.sheet === '<자>생활(학급 임원)-2차', look);
  {
    // 같은 이름의 기존 활동이 둘(1학기 · 2학기 실적을 따로 올려 둔 경우) — 후보를 모두 돌려준다(어느 것과 맞댈지는 줄을 읽어 본 뒤 sgbLookPick)
    const c5 = P.sgbCompare({ activities: [A('<누>창의(봉사)', '봉사활동 실적', 'a'), A('2학기 봉사활동 내역 (2)', '봉사활동 실적', 'b'), A('<자>교무(독서)', '독서', 'r')], schedules: [] },
      { activities: [A('2학기 봉사활동 내역 (3)', '봉사활동 실적', 'x')], schedules: [] });
    const l5 = P.sgbLookalikes(c5);
    check('— 같은 이름의 기존 활동이 둘이면 후보가 둘(처음 것만 보지 않는다)', l5.length === 1 && l5[0].cands.length === 2
      && l5[0].cands.map(o => o.sheet).join(' / ') === '<누>창의(봉사) / 2학기 봉사활동 내역 (2)' && l5[0].old === l5[0].cands[0], l5);
  }
}

// ── 2-3c. 관리자가 앱에서 고친 값 ── 원본은 그대로 두고 fix 에. 다시 올려도 남고, 받기에도 들어간다.
console.log('\n[관리자가 고친 값]');
{
  const meta0 = P.sgbBuildDocs(parsed).meta;
  const rb0 = meta0.activities.find(a => a.id === robot.id);
  rb0.fix = { title: '고친 활동명', dept: '진로진학부', tags: ['진'] };
  const eff = P.sgbApplyFix(meta0);
  const rb = eff.activities.find(a => a.id === robot.id);
  check('읽을 때 고친 값으로 덮어 보이고, 원래 값은 orig 에', rb.title === '고친 활동명' && rb.dept === '진로진학부' && rb.tags.join() === '진'
    && rb.orig.title === '진로탐색 로봇공학 캠프' && rb.orig.dept === '과학중점부' && rb.orig.tags.join() === '자,진', rb);
  check('— 원본 칸은 그대로(다시 올릴 때 원본끼리 맞대 본다)', rb0.title === '진로탐색 로봇공학 캠프' && rb0.dept === '과학중점부');
  check('— 고친 게 없는 활동은 그대로(orig 없음)', !eff.activities.find(a => a.id === math.id).orig);
  const plan = P.sgbExportPlan(eff, { [robot.id]: parsed.actRows.get(robot.id) }, { [robot.id]: rform });
  const rp = plan.find(x => x.name.includes('과중(로봇공학)'));
  const top = rp.form.rows.filter(r => r.r <= rp.form.h).flatMap(r => r.cells.map(c => c.t));
  check('엑셀로 받기 — 원본 양식의 위쪽 안내 칸이 고친 값(부서·활동명)', top.includes('고친 활동명') && top.includes('진로진학부') && !top.includes('과학중점부'), top);
  check('— 고친 꼬리표는 시트 이름에', rp.name === '<진>과중(로봇공학)-2차', rp.name);
  check('— 목차에도 고친 활동명·부서', plan[0].rows.some(r => r.includes('고친 활동명') && r.includes('진로진학부')));
  check('— 저장된 양식 자체는 안 건드린다(받을 때 복사본만)', rform.rows[0].cells.find(c => c.c === 2).t === '과학중점부');
  const c = P.sgbCompare(meta0, parsed);
  P.sgbStamp(c, 'kim@x', 'now');
  const again = [...c.same, ...c.changed].find(x => x.cur.id === robot.id)?.cur;
  check('부서가 틀린 이름 그대로 같은 파일을 다시 올려도 고친 값이 남는다', again?.fix?.title === '고친 활동명' && again.title === '진로탐색 로봇공학 캠프', again);
}

// ── 2-3c2. 관리자 줄 고치기(선생님 2026-11-30 「확인 필요 · 문의 들어오는 내용을 바로 수정」) ── 순수 함수
console.log('\n[관리자 줄 고치기]');
{
  const A0 = { id: 'r1', sheet: '<자>교무(독서)', key: '교무(독서)', title: '독서', dept: '교무부', area: '', path: '', note: '', tags: ['자'], body: '기재 내용', self: '', extra: [] };
  const R = (g, c, n, nm, b, i) => ({ g, c, n, nm, a: 'r1', b, i });
  const rows0 = [R(1, 1, 1, '김가람', '독서 토론에 참여함.', 0), R(1, 1, 2, '박나래', '토론 사회를 맡음.', 1), R(1, 2, 3, '최다솜', '발표함.', 2)];
  const raw = P.sgbActRecount(A0, rows0);
  const stamp = { by: 'adm@x', at: 't' };
  const noU = rows => JSON.stringify(rows.map(({ u, ...r }) => r));
  // 옮기기 — 1-1-2 박나래 줄이 사실은 1-2-5 박나래
  const e1 = P.sgbRowEdit(rows0, rows0[1], { g: 1, c: 2, n: 5, nm: '박나래' }, [], stamp);
  const moved = e1.rows[1];
  check('옮기기 — 학번만 바뀌고 내용·줄 차례(i)는 그대로, 원래 줄 지문(o)을 단다', moved.g === 1 && moved.c === 2 && moved.n === 5 && moved.b === '토론 사회를 맡음.'
    && moved.i === 1 && moved.o === P.sgbRowSig(rows0[1]) && e1.rows.length === 3, moved);
  check('— 고침 기록 하나(원래 줄 · 고친 줄 · 누가)', e1.rowFix.length === 1 && e1.rowFix[0].orig.n === 2 && e1.rowFix[0].now.n === 5 && e1.rowFix[0].by === 'adm@x', e1.rowFix);
  // 같은 줄을 다시 고친다(내용까지) — 기록은 하나, 원래 줄은 처음 것
  const e2 = P.sgbRowEdit(e1.rows, e1.rows[1], { b: '토론 사회를 맡아 진행함.' }, e1.rowFix, stamp);
  check('다시 고치기 — 기록은 하나로, 원래 줄은 처음 것 그대로', e2.rowFix.length === 1 && e2.rowFix[0].orig.n === 2 && e2.rowFix[0].now.n === 5
    && e2.rowFix[0].now.b === '토론 사회를 맡아 진행함.' && e2.rows[1].o === P.sgbRowSig(rows0[1]), e2.rowFix);
  // 원래대로
  const e3 = P.sgbRowEdit(e2.rows, e2.rows[1], { reset: true }, e2.rowFix, stamp);
  check('원래대로 — 원래 줄로, 기록 없음, 지문도 엑셀 그대로와 같다(바뀐 때 u 만 붙는다)', noU(e3.rows) === noU(rows0) && !e3.rowFix.length
    && P.sgbActRecount(A0, e3.rows.map(({ u, ...r }) => r)).hash === raw.hash && e3.rows[1].u === 't' && !e3.rows[0].u);
  // 원래와 똑같이 고치면 기록에서 빠진다
  check('— 원래와 똑같이 고쳐도 기록에서 빠진다', !P.sgbRowEdit(e1.rows, e1.rows[1], { g: 1, c: 1, n: 2, nm: '박 나래' }, e1.rowFix, stamp).rowFix.length);
  // 지우기 · 되살리기
  const d1 = P.sgbRowEdit(rows0, rows0[2], { del: true }, [], stamp);
  check('지우기 — 줄이 빠지고 기록에 원래 줄(del)', d1.rows.length === 2 && d1.rowFix[0].del && d1.rowFix[0].orig.nm === '최다솜');
  const d2 = P.sgbRowEdit(d1.rows, null, { restore: d1.rowFix[0].o, a: 'r1' }, d1.rowFix, stamp);
  check('되살리기 — 원래 자리(i 차례)로 돌아오고 기록은 빠진다', noU(d2.rows) === noU(rows0) && !d2.rowFix.length && d2.rows[2].u === 't', d2.rows);
  check('고친 줄에는 바뀐 때(u)', e1.rows[1].u === 't' && !e1.rows[0].u);
  // 다시 올렸을 때 — 원래 줄이 그대로면 다시 입히고, 부서가 그 줄을 고쳤으면 부서 것
  const fixes = [...e2.rowFix, ...P.sgbRowEdit(rows0, rows0[2], { del: true }, [], stamp).rowFix];
  const ap = P.sgbApplyRowFix(rows0, fixes);
  check('다시 올릴 때 입히기 — 옮긴 줄은 옮긴 대로, 지운 줄은 빠진다', ap.rows.length === 2 && ap.rows[1].c === 2 && ap.rows[1].n === 5 && ap.fix.length === 2, ap.rows);
  const rowsDept = [rows0[0], R(1, 1, 2, '박나래', '부서가 고친 문안.', 1), rows0[2]];
  const ap2 = P.sgbApplyRowFix(rowsDept, fixes);
  check('— 부서가 그 줄을 고쳐 올렸으면 부서 것(그 고침은 사라진다), 다른 고침은 남는다', ap2.rows.some(r => r.b === '부서가 고친 문안.' && r.n === 2)
    && ap2.fix.length === 1 && ap2.fix[0].del, ap2);
  // 올리기 — srcHash 로 「그대로」 를 가른다
  const fixed = { ...P.sgbActRecount(A0, ap.rows), srcHash: raw.hash, rowFix: fixes, since: 's', upd: 'u', by: 'dept@x' };
  const parsedAgain = { activities: [{ ...raw }], schedules: [], actRows: new Map([['r1', rows0]]) };
  const cmpA = P.sgbCompare({ activities: [fixed], schedules: [] }, parsedAgain);
  check('같은 파일을 다시 올리면 「그대로」(고친 활동도 — 고치기 전 지문으로 맞댄다)', cmpA.same.length === 1 && !cmpA.changed.length, [cmpA.same.length, cmpA.changed.length]);
  P.sgbStamp(cmpA, 'dept@x', 'now');
  const up = P.sgbRowFixUpload(parsedAgain);
  const ua = up.activities[0], ur = up.actRows.get('r1');
  check('— 고침을 다시 입혀 저장할 모양이 지금 것과 같다(문서를 다시 쓰지 않는다)', ua.hash === fixed.hash && ua.srcHash === raw.hash && ua.count === 2
    && JSON.stringify(ur) === JSON.stringify(ap.rows) && ua.byClass['1-2'] === 1 && ua.byClass['1-1'] === 1, [ua.hash, fixed.hash, ua.byClass]);
  check('— 실패 뒤 다시 올려도 두 번 입히지 않는다(받은 것을 안 바꾼다)', parsedAgain.actRows.get('r1') === rows0 && parsedAgain.activities[0].hash === raw.hash);
  const deptParsed = { activities: [P.sgbActRecount(A0, rowsDept)], schedules: [], actRows: new Map([['r1', rowsDept]]) };
  const cmpB = P.sgbCompare({ activities: [fixed], schedules: [] }, deptParsed);
  P.sgbStamp(cmpB, 'dept@x', 'now');
  const upB = P.sgbRowFixUpload(deptParsed);
  check('부서가 그 줄을 고쳐 올리면 「바뀜」 · 남은 고침(지운 줄)만 입힌다', cmpB.changed.length === 1 && upB.activities[0].rowFix.length === 1
    && upB.actRows.get('r1').length === 2 && upB.actRows.get('r1')[1].b === '부서가 고친 문안.', upB.activities[0]);
  const plain = { activities: [P.sgbActRecount(A0, rows0)], schedules: [], actRows: new Map([['r1', rows0]]) };
  check('고침이 없는 활동은 그대로(srcHash·rowFix 없음)', P.sgbRowFixUpload(plain).activities[0] === plain.activities[0]);
}

// ── 2-3c3. 학생 줄마다 바뀐 때(u) ── 선생님 2026-11-30 「수정 칩은 학생 기준으로」
console.log('\n[학생 기준 수정 꼬리표]');
{
  const R = (g, c, n, nm, b, i, u) => ({ g, c, n, nm, a: 'z', b, i, ...(u ? { u } : {}) });
  const old = [R(1, 1, 1, '김가람', '그대로인 문안.', 0), R(1, 1, 2, '박나래', '예전 문안.', 1, 'old-u'), R(1, 1, 3, '최다솜', '빠질 줄.', 2)];
  const cur = [R(1, 1, 1, '김가람', '그대로인 문안.', 0), R(1, 1, 2, '박나래', '고친 문안.', 1), R(1, 1, 4, '정하늘', '새로 들어온 줄.', 2)];
  const up = P.sgbRowUpd(cur, old, 'NOW');
  check('같은 학생·같은 내용은 옛 u 그대로(없으면 없음), 바뀐 줄 · 새로 들어온 줄은 지금', !up[0].u && up[1].u === 'NOW' && up[2].u === 'NOW', up);
  const up2 = P.sgbRowUpd([R(1, 1, 2, '박나래', '예전 문안.', 1)], old, 'NOW');
  check('— 안 바뀐 줄은 옛 u 를 잇는다', up2[0].u === 'old-u', up2);
  check('— 이름 띄어쓰기만 다르면 같은 줄', !P.sgbRowUpd([R(1, 1, 1, '김 가람', '그대로인 문안.', 0)], old, 'NOW')[0].u);
  const parsed = { activities: [{ id: 'z' }, { id: 'new' }], actRows: new Map([['z', cur], ['new', [R(2, 1, 1, '이보람', '처음 올린 활동.', 0)]]]) };
  const pu = P.sgbRowUpdUpload(parsed, { z: old }, 'NOW');
  check('올릴 때 — 다시 올린 활동만 u, 처음 올라온 활동은 안 단다, 받은 것은 안 바꾼다', pu.actRows.get('z')[1].u === 'NOW' && !pu.actRows.get('new')[0].u
    && !parsed.actRows.get('z')[1].u);
  const F = P.sgbFreshRow, now = Date.parse('2026-11-30T09:00:00Z'), d = n => new Date(now - n * 864e5).toISOString(), a = { id: 'z' };
  check('학생 꼬리표 — 그 학생 줄이 바뀌었을 때만(u 없으면 없음)', F(a, { a: 'z', u: d(1) }, '1-1-2', {}, now) === 'mod' && F(a, { a: 'z' }, '1-1-1', {}, now) === '');
  check('— 7일 안에 본 것은 회색 점, 7일이 지나고 본 것은 없음, 안 본 것은 담임이면 그대로 · 그 밖은 빨간 점(다른 학생을 본 것은 안 친다)',
    F(a, { u: d(2) }, '1-1-2', { 'z@1-1-2': d(2) }, now) === 'seen' && F(a, { u: d(10) }, '1-1-2', { 'z@1-1-2': d(9) }, now) === ''
    && F(a, { u: d(10) }, '1-1-2', {}, now, null, true) === 'mod' && F(a, { u: d(10) }, '1-1-2', {}, now) === 'dot'
    && F(a, { u: d(10) }, '1-1-2', { 'z@1-1-3': d(9) }, now, null, true) === 'mod');
}

// ── 첫 화면(안내판) 새 소식 ── 선생님 2026-12-01 「최근」 은 둘 다 — 지난번에 본 뒤(새) + 최근 7일
console.log('\n[첫 화면 새 소식]');
{
  const now = Date.parse('2026-12-01T09:00:00Z'), d = n => new Date(now - n * 864e5).toISOString(), prev = d(3);
  const A = (id, since, upd) => ({ id, since, upd });
  const r = P.sgbHomeActs([A('old', d(30), d(10)), A('wk', d(5), d(5)), A('mod', d(40), d(1)), A('far', d(20), d(20)), A('none'), A('pre', d(9), d(9))], prev, now);
  check('최근 7일 안이거나 지난번 뒤 바뀐 활동만, 최근 것부터 · 7일 지난 것 · 날짜 없는 옛 기록은 빠진다', r.map(x => x.a.id).join() === 'mod,wk', r.map(x => x.a.id));
  check('— 지난번(3일 전) 뒤 바뀐 것만 「새」, 처음 올림·수정을 가른다', r[0].isNew && !r[1].isNew && r[0].kind === 'mod' && r[1].kind === 'new', r);
  const r2 = P.sgbHomeActs([A('x', d(12), d(12))], d(15), now);
  check('— 7일이 지났어도 지난번 뒤에 바뀌었으면 「새」 로 보인다', r2.length === 1 && r2[0].isNew, r2);
  check('— 하루 넘게 앞선(잘못 적힌 앞날) 날짜는 빼고, 몇 시간 앞선 것은 시계 차로 보고 넣는다(GPT 검토 2026-12-01)',
    P.sgbHomeActs([A('fut', d(-30), d(-30)), A('skew', d(-0.1), d(-0.1))], prev, now).map(x => x.a.id).join() === 'skew');
  check('— 처음 연 기기(지난번 없음)는 「새」 없이 7일만', P.sgbHomeActs([A('y', d(1), d(1)), A('z', d(9), d(9))], '', now).map(x => `${x.a.id}${x.isNew}`).join() === 'yfalse');
  const docs = [{ key: '1-1-3', n: 3, nm: '가', items: [{ a: 'p', u: d(5) }, { a: 'q' }] }, { key: '1-1-1', n: 1, nm: '나', items: [{ a: 'p', u: d(1) }, { a: 'q', u: d(2) }] },
    { key: '1-1-2', n: 2, nm: '다', items: [{ a: 'p', u: d(20) }, { a: 'q' }] }, { key: '1-1-4', n: 4, nm: '라', items: [] }];
  const st = P.sgbHomeStus(docs, prev, now);
  {
    // 이번 배포(선생님 2026-12-02 「4차 뒤 추가된 시트는 NEW · 고쳐진 시트는 수정 — 오늘부터 1주일, 확인하지 못한 사람은 계속」)
    const rel = { at: d(10), new: ['n1'], mod: ['m1'] };   // 10일 전에 배포 — 지금은 1주일이 지남
    const A = { n1: { id: 'n1', since: d(30), upd: d(30) }, m1: { id: 'm1', since: d(60), upd: d(40) }, o1: { id: 'o1', since: d(60), upd: d(20) },
      a2: { id: 'a2', since: d(3), upd: d(3) }, b2: { id: 'b2', since: d(60), upd: d(2) }, l1: { id: 'l1', since: d(30), upd: d(5) } };
    const of = id => A[id];
    check('이번 배포 — 고른 활동만 배포한 때에 NEW · 수정, 배포 뒤에 또 바뀐 것은 고른 것이 아니라 그때 것으로',
      P.sgbRelKind(A.n1, rel) === 'new' && P.sgbRelKind(A.m1, rel) === 'mod' && P.sgbRelKind(A.o1, rel) === '' && P.sgbRelKind({ ...A.n1, upd: d(1) }, rel) === '');
    check('— 배포 앞에 바뀐(고르지 않은) 것은 새 소식 아님, 배포 뒤는 그대로', P.sgbEff(d(20), rel) === 0 && P.sgbEff(d(2), rel) === Date.parse(d(2)) && P.sgbEff(d(20), null) === Date.parse(d(20)));
    check('— 활동 꼬리표: 1주일이 지나도 안 본 담임에게는 NEW · 수정(그 밖은 빨간 점), 본 선생님에게는 없음, 고르지 않은 옛 것은 없음',
      P.sgbFresh(A.n1, {}, now, rel, true) === 'new' && P.sgbFresh(A.m1, {}, now, rel, true) === 'mod' && P.sgbFresh(A.n1, {}, now, rel) === 'dot'
      && P.sgbFresh(A.n1, { n1: A.n1.upd }, now, rel, true) === '' && P.sgbFresh(A.o1, {}, now, rel, true) === '');
    check('— 학생 카드: 「NEW」 로 고른 활동은 NEW, 배포 뒤 처음 올라온 활동(7일 안)도 NEW, 고르지 않은 옛 것은 없음(선생님 2026-12-02 「기록에는 왜 안 뜨냐」)',
      P.sgbFreshRow(A.n1, { a: 'n1' }, '1-1-1', {}, now, rel, true) === 'new' && P.sgbFreshRow(A.a2, { a: 'a2' }, '1-1-1', {}, now, rel, true) === 'new'
      && P.sgbFreshRow(A.o1, { a: 'o1' }, '1-1-1', {}, now, rel, true) === '' && P.sgbFreshRow(A.n1, { a: 'n1' }, '1-1-1', { 'n1@1-1-1': d(1) }, now, rel, true) === '');
    {
      const V = { id: 'v1', tags: ['누'], title: '봉사활동 실적', since: d(60), upd: d(40) }, VN = { id: 'v2', tags: ['누'], title: '3학년 봉사활동', since: d(30), upd: d(30) };
      const rv = { at: d(10), new: ['v2'], mod: ['v1'] }, ofv = id => ({ v1: V, v2: VN })[id];
      check('봉사는 NEW 만(선생님 2026-12-02 「봉사활동엔 NEW 만 띄우자」) — 수정으로 골라도 · 학생 줄이 바뀌어도 수정 없음, NEW 는 그대로',
        P.sgbFresh(V, {}, now, rv, true) === '' && P.sgbFresh(VN, {}, now, rv, true) === 'new' && P.sgbFreshRow(V, { a: 'v1', u: d(2) }, '1-1-1', {}, now, rv, true) === ''
        && P.sgbFreshRow(VN, { a: 'v2' }, '1-1-1', {}, now, rv, true) === 'new' && P.sgbStuChip([{ a: 'v1', u: d(2) }], ofv, '', rv, now, true) === ''
        && P.sgbStuChip([{ a: 'v1', u: d(2) }, { a: 'v2' }], ofv, '', rv, now, true) === 'new'
        && P.sgbHomeActs([V, VN], d(12), now, rv).map(x => x.a.id).join() === 'v2'
        && P.sgbHomeStus([{ key: '1-1-1', n: 1, nm: '가', items: [{ a: 'v1', u: d(1) }] }], '', now, rv, ofv).length === 0);
    }
    check('— 학생 카드: 「수정」 으로 고른 활동은 그 활동의 학생 모두 「수정」(안 본 동안), 본 뒤에는 없음',
      P.sgbFreshRow(A.m1, { a: 'm1' }, '1-1-1', {}, now, rel, true) === 'mod' && P.sgbFreshRow(A.m1, { a: 'm1' }, '1-1-1', { 'm1@1-1-1': d(1) }, now, rel, true) === '');
    const I = (...xs) => xs.map(([a, u]) => ({ a, ...(u ? { u } : {}) }));
    check('명단 칩 — 학생마다: 고른 NEW 활동 → NEW, 고른 수정 → 수정, 배포 뒤 새 활동(7일 안) → NEW, 자기 줄만 바뀜 → 수정, 둘 다면 늦은 쪽',
      P.sgbStuChip(I(['n1']), of, '', rel, now, true) === 'new' && P.sgbStuChip(I(['m1']), of, '', rel, now, true) === 'mod' && P.sgbStuChip(I(['a2']), of, '', rel, now, true) === 'new'
      && P.sgbStuChip(I(['b2', d(2)]), of, '', rel, now, true) === 'mod' && P.sgbStuChip(I(['n1'], ['b2', d(2)]), of, '', rel, now, true) === 'mod' && P.sgbStuChip(I(['o1']), of, '', rel, now, true) === '');
    check('— 1주일이 지난 칩은 그 학생 화면을 열어 보면 빠진다(소식보다 앞서 연 것은 안 친다), 기준이 없으면 7일만(옛 자료에 칩이 몰리지 않게)',
      P.sgbStuChip(I(['n1']), of, d(5), rel, now, true) === '' && P.sgbStuChip(I(['n1']), of, d(12), rel, now, true) === 'new' && P.sgbStuChip(I(['l1', d(20)]), of, '', null, now, true) === '');
    check('명단 칩(읽기 없이) — 이번 배포 학생 표 · 명단의 nw(새 활동) · md(자기 줄 바뀜)로, 1주일 지나면 연 뒤에는 없음, 배포 앞의 옛 것은 없음',
      P.sgbRosterChip({}, '1-1-1', '', { ...rel, stu: { '1-1-1': 'new' } }, now, true) === 'new' && P.sgbRosterChip({ md: d(2) }, '1-1-2', '', rel, now, true) === 'mod'
      && P.sgbRosterChip({ nw: d(3) }, '1-1-3', '', rel, now, true) === 'new' && P.sgbRosterChip({ nw: d(30) }, '1-1-4', '', rel, now, true) === ''
      && P.sgbRosterChip({}, '1-1-1', d(5), { ...rel, stu: { '1-1-1': 'mod' } }, now, true) === '');
    {
      const bp = { activities: [{ id: 'a1', since: d(2), title: '새 활동', tags: ['자'] }, { id: 'a2', since: d(30), title: '옛 활동', tags: ['진'] }], schedules: [],
        actRows: new Map([['a1', [{ g: 1, c: 1, n: 1, nm: '가', b: 'x' }]], ['a2', [{ g: 1, c: 1, n: 1, nm: '가', b: 'y', u: d(1) }, { g: 1, c: 1, n: 2, nm: '나', b: 'z', u: d(30) }]]]),
        students: [{ g: 1, c: 1, n: 1, nm: '가', items: [{ a: 'a1', b: 'x' }, { a: 'a2', b: 'y', u: d(1) }] }, { g: 1, c: 1, n: 2, nm: '나', items: [{ a: 'a2', b: 'z', u: d(30) }] }] };
      const ro = P.sgbBuildDocs(bp).meta.roster['1-1'];
      check('— 올릴 때 명단에 학생마다 nw · md 를 남긴다(학생 문서를 안 읽고 칩)', ro[0].nw === d(2) && ro[0].md === d(1) && ro[1].nw === d(30) && !ro[1].md, ro);
    }
    {
      // 신고(선생님 2026-12-03 「행특이 새로 들어온 건데 왜 NEW 가 안 떠」): 12/2 13:30 배포 → 13:52:04 행특 처음 올림 → 25초 뒤 고쳐 다시 올림.
      // since ≠ upd 라 「수정」 으로 보고, 그 학생 줄은 안 바뀌어 이름 옆에 아무 칩도 없었다 → 처음 올린 지 1주일 안이면 다시 올려도 NEW
      const at = '2026-12-02T04:30:11.544Z', n2 = Date.parse('2026-12-03T00:30:00Z');
      const rr = { at, new: [], mod: [], stu: {} };
      const H = { id: 'h1', tags: ['행'], title: '감사 편지', since: '2026-12-02T04:52:04.862Z', upd: '2026-12-02T04:52:29.520Z', byClass: { '1-9': 3 } };
      const ofh = id => ({ h1: H })[id];
      check('— 배포 뒤 처음 올리고 곧 고쳐 올린 활동: 줄이 그대로인 학생도 · 바뀐 학생도 NEW(명단 · 학생 카드 · 활동 · 반 · 첫 화면)',
        P.sgbStuChip([{ a: 'h1' }], ofh, '', rr, n2) === 'new' && P.sgbStuChip([{ a: 'h1', u: H.upd }], ofh, '', rr, n2) === 'new'
        && P.sgbFreshRow(H, { a: 'h1' }, '1-9-4', {}, n2, rr) === 'new' && P.sgbFreshRow(H, { a: 'h1', u: H.upd }, '1-9-4', {}, n2, rr) === 'new'
        && P.sgbFresh(H, {}, n2, rr) === 'new' && P.sgbClassChip('1-9', [H], '', rr, n2) === 'new' && P.sgbHomeActs([H], '', n2, rr)[0]?.kind === 'new');
      const bh = { activities: [H], schedules: [], actRows: new Map([['h1', [{ g: 1, c: 9, n: 4, nm: '가', b: 'x', u: H.upd }]]]),
        students: [{ g: 1, c: 9, n: 4, nm: '가', items: [{ a: 'h1', b: 'x', u: H.upd }] }] };
      const rh = P.sgbBuildDocs(bh).meta.roster['1-9'][0];
      check('— 명단 nw · md 도 같게: 처음 올린 지 1주일 안에 바뀐 줄은 md(수정)로 안 남긴다', rh.nw === H.since && !rh.md, rh);
      const L = { id: 'h2', tags: ['행'], since: '2026-11-20T00:00:00Z', upd: '2026-12-02T05:00:00Z' };
      check('— 처음 올린 지 1주일이 지나 고친 것은 그대로 「수정」', P.sgbFresh(L, {}, n2, rr) === 'mod' && P.sgbStuChip([{ a: 'h2', u: L.upd }], () => L, '', rr, n2) === 'mod');
    }
    const acts = [{ ...A.n1, byClass: { '1-1': 3 } }, { ...A.m1, byClass: { '1-2': 1 } }, { ...A.o1, byClass: { '1-3': 2 } }];
    check('반 칩 — 그 반에 줄이 있는 활동으로(고른 NEW → NEW, 고른 수정 → 수정, 고르지 않은 옛 것 → 없음), 연 뒤에는 빠진다',
      P.sgbClassChip('1-1', acts, '', rel, now, true) === 'new' && P.sgbClassChip('1-2', acts, '', rel, now, true) === 'mod' && P.sgbClassChip('1-3', acts, '', rel, now, true) === ''
      && P.sgbClassChip('1-1', acts, d(1), rel, now, true) === '');
    const relNew = { at: d(2), new: ['n1'], mod: [] };
    check('— 배포 뒤 1주일 안에는 본 선생님에게 회색 점, 안내판도 같은 기준', P.sgbFresh(A.n1, { n1: A.n1.upd, 'n1@at': d(1) }, now, relNew) === 'seen'
      && P.sgbHomeActs([A.n1, A.o1], '', now, relNew).map(x => `${x.a.id}${x.kind}`).join() === 'n1new' && !P.sgbHomeAt(d(5), '', now, relNew));
  }
  check('우리 반 바뀐 학생 — 줄이 바뀐 때(u)로, 지난번 뒤 바뀐 학생 먼저 · 그다음 번호 차례, 7일 지난 학생은 빠진다',
    st.map(x => `${x.key}${x.isNew ? '새' : ''}`).join() === '1-1-1새,1-1-3' && st[0].acts.join() === 'p,q', st);
}

// ── 2-3d. 추가·수정 꼬리표 ── 7일은 모두에게, 그 뒤에는 안 본 담임에게 볼 때까지(그 밖은 빨간 점 — 표는 2-3e)
console.log('\n[추가·수정 꼬리표]');
{
  const F = P.sgbFresh, now = Date.parse('2026-10-28T09:00:00Z'), d = n => new Date(now - n * 864e5).toISOString();
  check('올린 지 7일 안 — 추가(처음 날짜 = 바뀐 날짜) · 수정', F({ id: 'a', since: d(1), upd: d(1) }, {}, now) === 'new' && F({ id: 'a', since: d(30), upd: d(2) }, {}, now) === 'mod');
  check('— 7일 안에 이미 봤으면 회색 점', F({ id: 'a', since: d(2), upd: d(2) }, { a: d(2) }, now) === 'seen');
  check('7일이 지나도 안 본 담임에게는 그대로 보인다, 그 밖은 빨간 점', F({ id: 'a', since: d(10), upd: d(10) }, {}, now, null, true) === 'new' && F({ id: 'a', since: d(10), upd: d(10) }, {}, now) === 'dot');
  check('— 7일이 지나고 이미 봤으면 안 보인다', F({ id: 'a', since: d(10), upd: d(10) }, { a: d(10) }, now) === '');
  check('— 본 뒤에 다시 바뀌었으면 다시 보인다(수정)', F({ id: 'a', since: d(30), upd: d(9) }, { a: d(20) }, now, null, true) === 'mod' && F({ id: 'a', since: d(30), upd: d(3) }, { a: d(20) }, now) === 'mod');
  check('날짜가 없는 옛 기록은 꼬리표 없음', F({ id: 'a' }, {}, now) === '');
}

// ── 2-3d2. 활동명이 같은 기존 활동과 줄 단위로 맞대기 · 합치기 ── 선생님 2026-12-21 「내용이 동일한 게 몇 건이고 추가된 게 몇 건인지 …
// 중복된 거 제외하고 합치기 · 합칠지 따로 추가할지 교체할지 정할 수 있게 정보를」
console.log('\n[같은 활동명 — 줄 맞대기 · 합치기]');
{
  const EX = ['시작일자', '종료일자', '시간', '봉사활동내용'];
  const A = (id, extra, more = {}) => ({ id, sheet: id, title: '봉사활동 실적', dept: '창의교육부', area: '봉사활동 누가기록', tags: ['누'], body: '', self: '', extra, ...more });
  const R = (a, g, c, n, nm, x, i, more = {}) => ({ g, c, n, nm, a, x, i, ...more });
  const old = A('old', EX, { parts: { 1: 1 }, ver: 'v1', hash: 'h0', count: 3, byClass: { '1-1': 3 }, since: 'S', upd: 'U', by: 'kim', file: 'vol-1.xlsx' });
  const oldRows = [R('old', 1, 1, 1, '김가람', ['2026.09.01.', '2026.09.01.', '2', '교내 환경 정화'], 0, { u: 'u0' }),
    R('old', 1, 1, 1, '김가람', ['2026.09.15.', '2026.09.15.', '3', '급식 도우미'], 1), R('old', 1, 1, 2, '최다온', ['2026.09.01.', '2026.09.01.', '2', '교내 환경 정화'], 2)];
  const cur = A('cur', EX);
  const curRows = [R('cur', 1, 1, 1, '김 가람', ['2026.09.01.', '2026.09.01.', '2', '교내 환경 정화'], 0),      // 같은 줄(이름 띄어쓰기)
    R('cur', 1, 1, 1, '김가람', ['2026.09.15.', '2026.09.15.', '4', '급식 도우미'], 1),                          // 고친 줄(3 → 4시간)
    R('cur', 1, 1, 2, '최다온', ['2026.09.01.', '2026.09.01.', '2', '교내  환경\n정화'], 2),                    // 같은 줄(띄어쓰기 · 줄바꿈만 다름)
    R('cur', 1, 1, 2, '최다온', ['2026.10.20.', '2026.10.20.', '1', '도서관 정리'], 3)];                         // 새 줄
  const d = P.sgbLookDiff(old, oldRows, cur, curRows);
  check('줄 맞대기 — 같은 줄 2 · 이 파일에만 2(고친 줄 · 새 줄) · 기존에만 1, 그 가운데 같은 학생의 새 줄과 짝지어지는 것(고쳐 쓴 줄로 보임) 1',
    d.cols === 'same' && d.oldN === 3 && d.curN === 4 && d.same === 2 && d.add === 2 && d.gone === 1 && d.pairs === 1
    && d.addRows.map(r => r.x[2]).join() === '4,1' && d.goneRows.map(r => r.x[2]).join() === '3', d);
  {
    // 같은 이름의 기존 활동이 여럿이면 가장 많이 겹치는 것과 맞댄다 — 처음 것(1학기)하고만 맞대면 2학기 것을 고쳐 낸 파일이 「같은 줄 0건」 으로 나와 또 따로 추가된다
    const sem1 = [R('s1', 1, 1, 1, '김가람', ['2026.05.30.', '2026.05.30.', '4', '1학기 활동'], 0)];
    const pk = P.sgbLookPick(cur, curRows, [{ old: A('s1', EX), rows: sem1 }, { old, rows: oldRows }]);
    check('같은 이름의 기존 활동이 둘 — 가장 많이 겹치는 것(같은 줄 2)을 고른다(처음 것은 같은 줄 0), 후보 수도 알려 준다',
      pk.old === old && pk.rows === oldRows && pk.diff.same === 2 && pk.n === 2, pk && [pk.old.id, pk.diff.same, pk.n]);
    const pk0 = P.sgbLookPick(cur, [R('cur', 2, 3, 4, '한새벽', ['2026.11.01.', '2026.11.01.', '2', '다른 활동'], 0)], [{ old: A('s1', EX), rows: sem1 }, { old, rows: oldRows }]);
    check('— 어느 것과도 안 겹치면 처음 것(지금 차례 그대로)', pk0.old.id === 's1' && pk0.diff.same === 0, pk0 && pk0.old.id);
    check('— 후보가 없으면(줄을 하나도 못 읽음) null', P.sgbLookPick(cur, curRows, []) === null);
  }
  const d0 = P.sgbLookDiff(old, oldRows, cur, [R('cur', 2, 3, 4, '한새벽', ['2026.11.01.', '2026.11.01.', '2', '다른 활동'], 0)]);
  check('— 겹치는 줄이 없으면 같은 줄 0(이름만 같은 다른 자료)', d0.same === 0 && d0.add === 1 && d0.gone === 3 && d0.pairs === 0, d0);
  const dSup = P.sgbLookDiff(old, oldRows, cur, [...oldRows.map(r => ({ ...r, a: 'cur' })), R('cur', 1, 1, 2, '최다온', ['2026.10.20.', '2026.10.20.', '1', '도서관 정리'], 3)]);
  check('— 기존 줄이 이 파일에 다 있으면 기존에만 0', dSup.same === 3 && dSup.add === 1 && dSup.gone === 0, dSup);
  const twice = [R('old', 1, 1, 1, '김가람', ['a', 'a', '1', '같은 줄'], 0), R('old', 1, 1, 1, '김가람', ['a', 'a', '1', '같은 줄'], 1)];
  const dTw = P.sgbLookDiff(old, twice, cur, [0, 1, 2].map(i => R('cur', 1, 1, 1, '김가람', ['a', 'a', '1', '같은 줄'], i)));
  check('— 똑같은 줄이 여러 번이면 개수만큼만 같은 줄(기존 2 · 이 파일 3 → 같은 줄 2 · 이 파일에만 1)', dTw.same === 2 && dTw.add === 1 && dTw.gone === 0, dTw);
  const dFmt = P.sgbLookDiff(old, oldRows, cur, [R('cur', 1, 1, 1, '김가람', ['2026-9-1', '2026. 9. 1.', 2.0, '교내 환경 정화'], 0),
    R('cur', 1, 1, 1, '김가람', ['2026/09/15', '2026.09.15', '3.0', '급식 도우미'], 1), R('cur', 1, 1, 2, '최다온', ['2026.09.02.', '2026.09.01.', '2', '교내 환경 정화'], 2)]);
  check('— 날짜 · 숫자를 다르게 적어도 같은 줄(2026.09.01. = 2026-9-1, 2 = 2.0), 날짜가 정말 다르면 다른 줄', dFmt.same === 2 && dFmt.add === 1 && dFmt.gone === 1, dFmt);
  // 칸 차례만 다른 시트 — 이름으로 짝지어 맞대고, 더할 줄은 기존 칸 차례로 옮긴다
  const curRe = A('cur', ['봉사활동내용', '시작일자', '종료일자', '시간']);
  const re = x => [x[3], x[0], x[1], x[2]];
  const dRe = P.sgbLookDiff(old, oldRows, curRe, curRows.map(r => ({ ...r, x: re(r.x) })));
  check('칸 차례만 다르면 — 칸 이름으로 짝지어 같은 결과, 더할 줄은 기존 칸 차례로', dRe.cols === 'reorder' && dRe.same === 2 && dRe.add === 2 && dRe.gone === 1
    && dRe.addRows.map(r => r.x.join('|')).join(' / ') === '2026.09.15.|2026.09.15.|4|급식 도우미 / 2026.10.20.|2026.10.20.|1|도서관 정리', dRe);
  // 칸 구성이 다른 시트 — 공통 칸으로만 맞대고(합치기는 안 됨), 서로 없는 칸을 알려 준다
  const curDf = A('cur', ['시작일자', '시간', '봉사활동내용', '회차']);
  const dDf = P.sgbLookDiff(old, oldRows, curDf, curRows.map(r => ({ ...r, x: [r.x[0], r.x[2], r.x[3], '1'] })));
  check('칸 구성이 다르면 — 공통 칸으로 맞댄 건수 + 서로 없는 칸(기존에만 종료일자 · 이 파일에만 회차), 합치기 불가',
    dDf.cols === 'diff' && dDf.same === 2 && dDf.add === 2 && dDf.gone === 1 && dDf.onlyOld.join() === '종료일자' && dDf.onlyCur.join() === '회차', dDf);
  const dBody = P.sgbLookDiff({ ...old, body: '기재 내용' }, oldRows, cur, curRows);
  check('— 기재 문안 칸이 한쪽에만 있어도 칸 구성이 다른 것', dBody.cols === 'diff', dBody.cols);

  // 합치기 — 기존 활동(id · 시트 이름 그대로)에 이 파일에만 있는 줄을 뒤에 더한다
  const mg = P.sgbLookMerge(old, oldRows, d, 'vol-2.xlsx');
  check('합치기 — 기존 활동 그대로(id · 시트)에 줄만 더한다: 기존 3 + 이 파일에만 2 = 5건, 건수 · 반별 건수 · 지문을 다시',
    mg.act.id === 'old' && mg.act.sheet === 'old' && mg.act.count === 5 && mg.act.byClass['1-1'] === 5 && mg.act.hash !== 'h0' && mg.act.file === 'vol-2.xlsx'
    && !('parts' in mg.act) && !('ver' in mg.act) && !('srcHash' in mg.act) && mg.act.since === 'S', mg.act);
  check('— 줄: 기존 줄이 제 차례로 먼저(바뀐 때 u 는 떼고), 더한 줄은 기존 활동의 줄로(a · 이어지는 차례 i)',
    mg.rows.length === 5 && mg.rows.every(r => r.a === 'old' && !('u' in r)) && mg.rows.map(r => r.i).join() === '0,1,2,3,4'
    && mg.rows.map(r => r.x[2]).join() === '2,3,2,4,1', mg.rows);
  {
    // 올리기와 같은 길 — 도장 · 줄마다 바뀐 때: 그대로인 기존 줄은 옛 u, 더한 줄만 지금
    const c = { added: [], same: [], changed: [{ kind: 'act', cur: mg.act, old }] };
    P.sgbStamp(c, 'lee', 'NOW');
    const up = P.sgbRowUpdUpload(P.sgbRowFixUpload({ activities: [mg.act], schedules: [], actRows: new Map([['old', mg.rows]]) }), { old: oldRows }, 'NOW');
    const rr = up.actRows.get('old');
    check('— 올리면: 처음 올린 때는 옛것 · 바뀐 때만 지금, 그대로인 기존 줄은 옛 u(없으면 없음) · 더한 줄만 지금',
      mg.act.since === 'S' && mg.act.upd === 'NOW' && mg.act.by === 'lee' && rr[0].u === 'u0' && !rr[1].u && !rr[2].u && rr[3].u === 'NOW' && rr[4].u === 'NOW', rr);
  }
  {
    // 관리자가 고친 줄 · 지운 줄 — 부서 파일에는 고치기 전 것이 들어 있다. 같은 줄로 보고 다시 더하지 않으며, 합친 뒤에도 고침이 남는다
    const fixedNow = { g: 1, c: 1, n: 1, nm: '김가람', x: ['2026.09.15.', '2026.09.15.', '5', '급식 도우미'] };
    const origFix = { g: 1, c: 1, n: 1, nm: '김가람', x: ['2026.09.15.', '2026.09.15.', '3', '급식 도우미'] };
    const origDel = { g: 1, c: 1, n: 2, nm: '최다온', x: ['2026.09.08.', '2026.09.08.', '9', '잘못 올라온 줄'] };
    const oFix = P.sgbRowSig(origFix), oDel = P.sgbRowSig(origDel);
    const oldF = { ...old, rowFix: [{ o: oFix, orig: origFix, now: fixedNow, by: 'adm', at: 'T' }, { o: oDel, orig: origDel, del: true, by: 'adm', at: 'T' }], srcHash: 'src' };
    const oldRowsF = [oldRows[0], { ...fixedNow, a: 'old', i: 1, o: oFix }, oldRows[2]];
    const curF = [...curRows.filter((_, i) => i !== 1), R('cur', 1, 1, 1, '김가람', origFix.x, 1), R('cur', 1, 1, 2, '최다온', origDel.x, 4)];
    const dF = P.sgbLookDiff(oldF, oldRowsF, cur, curF);
    check('관리자가 고친 줄 · 지운 줄 — 고치기 전 줄과도 같은 줄로(다시 더하지 않는다): 같은 줄 4 · 이 파일에만 1(도서관 정리) · 기존에만 0',
      dF.same === 4 && dF.add === 1 && dF.gone === 0 && dF.addRows[0].x[3] === '도서관 정리', dF);
    const mF = P.sgbLookMerge(oldF, oldRowsF, dF, 'f.xlsx');
    const cF = { added: [], same: [], changed: [{ kind: 'act', cur: mF.act, old: oldF }] };
    P.sgbStamp(cF, 'lee', 'NOW');
    const upF = P.sgbRowFixUpload({ activities: [mF.act], schedules: [], actRows: new Map([['old', mF.rows]]) });
    const rf = upF.actRows.get('old'), af = upF.activities[0];
    check('— 합친 뒤에도 고친 값(5시간)이 그대로 · 지운 줄은 다시 안 생기고 · 고침 기록(되돌리기 · 되살리기)도 남는다',
      rf.length === 4 && rf.map(r => r.x[2]).join() === '2,5,2,1' && rf[1].o === oFix && !rf.some(r => r.x[3] === '잘못 올라온 줄')
      && af.rowFix.length === 2 && af.count === 4 && !!af.srcHash, { rf, rowFix: af.rowFix });
  }
}

// ── 2-3e. 표시의 모양 — NEW · 수정 · 빨간 점 · 회색 점 ── 선생님과 표로 정함(2026-12-23). 부서 선생님은 반 학생을 일일이 열어 보지 않아 NEW 가 끝없이
// 남았다 → 담임의 자기 반만 열어 볼 때까지, 그 밖은 1주일 NEW · 그 뒤 1주일 빨간 점. 열어 본 것은 회색 점(실수로 눌러도 어느 학생이었는지 알게 — 2026-12-17 신고).
//                       자기 반(담임)                  그 밖(부서 선생님 · 관리자 · 담임이 남의 반을 볼 때)
//   1주일 안 · 안 열어 봄   NEW                           NEW
//   1주일 안 · 열어 봄      회색 점(1주일이 될 때까지)      회색 점(1주일이 될 때까지)
//   1주일 뒤 · 안 열어 봄   NEW(열어 볼 때까지)            빨간 점(올라온 지 2주까지)
//   1주일 뒤 · 열어 봄      회색 점(그날 밤 12시까지)       없음(바로)
// 날짜는 이 기기의 날짜(자정)로 가른다 — 어느 시간대에서 돌려도 같게 지역 시각으로 만든다
console.log('\n[표시의 모양 — NEW · 빨간 점 · 회색 점]');
{
  const at = (mo, dd, h, mi = 0) => new Date(2026, mo - 1, dd, h, mi), iso = x => x.toISOString();
  const now = at(12, 17, 14).getTime();
  const today = iso(at(12, 17, 9)), justNow = iso(at(12, 17, 13, 59)), midnight = iso(at(12, 17, 0)), yest = iso(at(12, 16, 23, 59));
  check('sgbSeenAt(안내판의 「지난번」) — 오늘 본 것은 아직 안 본 것(0), 어제까지 본 것은 그때', P.sgbSeenAt(today, now) === 0 && P.sgbSeenAt(justNow, now) === 0
    && P.sgbSeenAt(midnight, now) === 0 && P.sgbSeenAt(yest, now) === Date.parse(yest) && P.sgbSeenAt('', now) === 0 && P.sgbSeenAt(undefined, now) === 0);
  const relOf = d => ({ at: iso(d), new: ['n1'], mod: ['m1'], stu: { '1-1-1': 'new' } });
  const R2 = relOf(at(12, 15, 8)), R10 = relOf(at(12, 7, 8)), R20 = relOf(at(11, 27, 8));          // 배포한 지 2일 · 10일 · 20일
  const N = { id: 'n1', since: iso(at(11, 1, 9)), upd: iso(at(11, 1, 9)), byClass: { '1-1': 2 } }, M = { id: 'm1', since: iso(at(10, 1, 9)), upd: iso(at(11, 1, 9)) };
  const of = id => ({ n1: N, m1: M })[id];
  // 다섯 곳이 모두 같은 답이어야 한다 — 명단(학생 문서로) · 명단(읽기 없이) · 활동별 목록 · 학생 화면의 줄 · 반
  const every = (rel, seen, own) => { const r = [P.sgbStuChip([{ a: 'n1' }], of, seen, rel, now, own), P.sgbRosterChip({}, '1-1-1', seen, rel, now, own),
    P.sgbFresh(N, seen ? { n1: N.upd, 'n1@at': seen } : {}, now, rel, own), P.sgbFreshRow(N, { a: 'n1' }, '1-1-1', seen ? { 'n1@1-1-1': seen } : {}, now, rel, own),
    P.sgbClassChip('1-1', [N], seen, rel, now, own)]; return r.every(x => x === r[0]) ? r[0] : r; };
  const HOME = true, OTHER = false;
  check('1주일 안 · 안 열어 봄 → 담임도 그 밖도 NEW', every(R2, '', HOME) === 'new' && every(R2, '', OTHER) === 'new', [every(R2, '', HOME), every(R2, '', OTHER)]);
  check('1주일 안 · 열어 봄 → 회색 점, 다음 날에도 그대로(1주일이 될 때까지)', [HOME, OTHER].every(o => every(R2, today, o) === 'seen' && every(R2, yest, o) === 'seen'),
    [HOME, OTHER].map(o => [every(R2, today, o), every(R2, yest, o)]));
  check('1주일 뒤 · 안 열어 봄 → 담임은 NEW 그대로(20일이 지나도), 그 밖은 빨간 점', every(R10, '', HOME) === 'new' && every(R20, '', HOME) === 'new' && every(R10, '', OTHER) === 'dot',
    [every(R10, '', HOME), every(R20, '', HOME), every(R10, '', OTHER)]);
  check('— 그 밖의 빨간 점은 올라온 지 2주까지(20일 된 것은 없음)', every(R20, '', OTHER) === '', every(R20, '', OTHER));
  check('1주일 뒤 · 열어 봄 → 담임은 그날 밤 12시까지 회색 점(어제 본 것은 없음), 그 밖은 바로 없음',
    every(R10, today, HOME) === 'seen' && every(R10, midnight, HOME) === 'seen' && every(R10, yest, HOME) === '' && every(R10, today, OTHER) === '' && every(R10, yest, OTHER) === '',
    [every(R10, today, HOME), every(R10, midnight, HOME), every(R10, yest, HOME), every(R10, today, OTHER), every(R10, yest, OTHER)]);
  // 꼭 맞는 때 — 7일 · 14일
  const edge = (ms, own) => every(relOf(new Date(now - ms)), '', own), D = 864e5;
  check('— 꼭 7일 · 14일에 바뀐다: 7일 1분 전 NEW → 7일 빨간 점, 14일 1분 전 빨간 점 → 14일 없음', edge(7 * D - 6e4, OTHER) === 'new' && edge(7 * D, OTHER) === 'dot'
    && edge(14 * D - 6e4, OTHER) === 'dot' && edge(14 * D, OTHER) === '', [edge(7 * D - 6e4, OTHER), edge(7 * D, OTHER), edge(14 * D - 6e4, OTHER), edge(14 * D, OTHER)]);
  // 수정도 같은 규칙(글자만 다르다) — 본 것은 똑같이 회색 점, 그 밖의 오래된 것은 똑같이 빨간 점
  const mod = (rel, seen, own) => { const r = [P.sgbStuChip([{ a: 'm1' }], of, seen, rel, now, own), P.sgbFresh(M, seen ? { m1: M.upd, 'm1@at': seen } : {}, now, rel, own),
    P.sgbFreshRow(M, { a: 'm1' }, '1-1-1', seen ? { 'm1@1-1-1': seen } : {}, now, rel, own)]; return r.every(x => x === r[0]) ? r[0] : r; };
  check('「수정」 도 같은 표 — 안 본 것은 수정, 본 것은 회색 점, 그 밖의 1주일 지난 것은 빨간 점', mod(R2, '', HOME) === 'mod' && mod(R2, today, OTHER) === 'seen' && mod(R10, '', HOME) === 'mod'
    && mod(R10, '', OTHER) === 'dot' && mod(R10, today, HOME) === 'seen' && mod(R10, today, OTHER) === '' && mod(R20, '', OTHER) === '',
    [mod(R2, '', HOME), mod(R2, today, OTHER), mod(R10, '', HOME), mod(R10, '', OTHER), mod(R10, today, HOME), mod(R10, today, OTHER), mod(R20, '', OTHER)]);
  // 소식이 둘 — 5일 전에 열어 봤는데 이틀 전에 또 올라왔으면 다시 NEW(먼저 것을 본 것으로 새것까지 본 것이 되지 않는다)
  const L = { id: 'l1', since: iso(at(12, 15, 8)), upd: iso(at(12, 15, 8)) }, of2 = id => ({ n1: N, l1: L })[id], two = [{ a: 'n1' }, { a: 'l1' }], d5 = iso(at(12, 12, 8));
  check('본 뒤에 새것이 또 올라오면 다시 NEW, 그것까지 열어 보면 회색 점', [HOME, OTHER].every(o => P.sgbStuChip(two, of2, d5, R10, now, o) === 'new' && P.sgbStuChip(two, of2, yest, R10, now, o) === 'seen'),
    [HOME, OTHER].map(o => [P.sgbStuChip(two, of2, d5, R10, now, o), P.sgbStuChip(two, of2, yest, R10, now, o)]));
  check('— 안 본 것이 하나라도 있으면 글자 칩이 점보다 앞선다(오래된 것 하나 + 새것 하나 → NEW)', P.sgbStuChip(two, of2, '', R10, now, OTHER) === 'new');
  // 활동 — 배포하기 앞에 본 것은 배포한 소식을 본 것이 아니다. 본 때가 없는 옛 표시(12-17 앞)는 본 것으로 둔다(이미 본 활동이 한꺼번에 NEW 로 살아나지 않게)
  const before = { n1: N.upd, 'n1@at': iso(at(12, 1, 9)) };
  check('활동 — 배포하기 앞에 연 것은 아직 안 본 것, 본 때가 없는 옛 표시는 본 것으로', P.sgbFresh(N, before, now, R2, OTHER) === 'new' && P.sgbFresh(N, before, now, R10, HOME) === 'new'
    && P.sgbFresh(N, { n1: N.upd }, now, R2, OTHER) === 'seen' && P.sgbFresh(N, { n1: N.upd }, now, R10, HOME) === '',
    [P.sgbFresh(N, before, now, R2, OTHER), P.sgbFresh(N, before, now, R10, HOME), P.sgbFresh(N, { n1: N.upd }, now, R2, OTHER), P.sgbFresh(N, { n1: N.upd }, now, R10, HOME)]);
  check('— 보통 올린 활동은 그 판을 봤으면 본 것(이 기기 시계가 올린 기기보다 늦어 본 때가 앞서도)', P.sgbFresh(L, { l1: L.upd, 'l1@at': iso(at(12, 15, 7, 58)) }, now, R10, OTHER) === 'seen');
  check('배포 기준이 없으면 명단은 1주일까지만(옛 자료에 표시가 몰리지 않게)', P.sgbStuChip([{ a: 'l1' }], of2, '', null, now, HOME) === 'new'
    && P.sgbStuChip([{ a: 'n1' }], of2, '', null, now, HOME) === '' && P.sgbStuChip([{ a: 'n1' }], of2, '', null, now, OTHER) === '');
}

// ── 2-4. 표준 양식 ── 부서에 나눠 줄 빈 양식(tests/make-saenggibu-template.mjs). 앱이 그대로 읽어야 하고,
// 모양은 원래 쓰던 통합 엑셀을 따른다. 파서가 바뀌어 양식과 어긋나면 여기서 잡힌다.
console.log('\n[표준 양식]');
// 지금 나눠 주는 양식 — 선생님이 만든 파일 그대로(학생 줄 값만 비움). 앱의 「양식 받기」 가 이 두 파일을 준다(2026-10-28)
// 추가 기재 칸 판(2026-10-28 교체) — 자기평가서 칸 + 기재 내용, 시트 보호는 열 너비·서식·열/행 넣고 빼기를 허용
for (const [fname, hr, extra, self] of [['saenggibu-form.xlsx', 5, '', ''], ['saenggibu-form-extra.xlsx', 4, '', '자기평가서']]){
  const fp = path.join(ROOT, 'docs', fname);
  const wb = XLSX.read(fs.readFileSync(fp), { type: 'buffer', cellFormula: true });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const left = Object.keys(ws).filter(k => k[0] !== '!' && (c => c.r >= hr && c.c >= 1 && c.c <= 7)(XLSX.utils.decode_cell(k)) && String(ws[k].v ?? '').trim());
  check(`${fname} — 학생 줄에 값이 없다(공개 저장소)`, left.length === 0, left.slice(0, 5));
  // 숨긴 A열(학번 수식)의 계산값 — 원래 파일의 학번이 남아 있던 것을 지웠다(2026-10-29). 빈 줄의 계산값 '0000' 만
  const hak = Object.keys(ws).filter(k => k[0] !== '!' && (c => c.r >= hr && c.c === 0)(XLSX.utils.decode_cell(k)) && !/^0*$/.test(String(ws[k].v ?? '').trim()));
  check(`${fname} — 숨긴 A열(학번 수식)에 남은 계산값이 없다(공개 저장소)`, hak.length === 0, hak.slice(0, 5));
  const tp = P.sgbParseBook(P.sgbBookToSheets(XLSX, wb));
  const ta = tp.activities[0];
  check(`${fname} — 앱이 읽는다: 기재 내용 칸, 입력 영역(드롭다운 G2)·경로(VLOOKUP G3), 숨긴 참고 표는 안 섞임`, tp.activities.length === 1 && ta.body === '기재 내용'
    && ta.area === String(ws.G2?.v) && /VLOOKUP/.test(ws.G3?.f || '') && !!ta.path && ta.extra.filter(x => !/^0+$/.test(x)).join() === extra && ta.self === self, ta);
  const ew = new ExcelJS.Workbook(); await ew.xlsx.readFile(fp);
  check(`${fname} — 드롭다운·숨긴 참고 표(AA·AB)·학번 수식(A열) 그대로`, ew.worksheets[0].getCell('G2').dataValidation?.type === 'list'
    && ew.worksheets[0].getColumn(27).hidden && /TEXT/.test(String(ws['A' + (hr + 1)]?.f || '')));
  if (fname.includes('extra')){ const sp = ew.worksheets[0].sheetProtection || {};
    check(`${fname} — 시트 보호 중에도 열 너비·서식·열/행 넣고 빼기는 된다`, sp.sheet && sp.formatColumns && sp.formatRows && sp.formatCells
      && sp.insertColumns && sp.deleteColumns && sp.insertRows && sp.deleteRows, sp); }
}
{
  const { makeTemplate, TEMPLATE_NAME } = await import('./make-saenggibu-template.mjs');
  const tf = await makeTemplate(ExcelJS, TMP);
  const tp = P.sgbParseBook(P.sgbBookToSheets(XLSX, XLSX.read(fs.readFileSync(tf), { type: 'buffer' })));
  const [ta, tb] = tp.activities;
  check('활동 시트 2개를 읽고, 건너뛰는 건 「작성 안내」 하나(꼬리표 없음)', path.basename(tf) === TEMPLATE_NAME
    && tp.activities.length === 2 && tp.skipped.length === 1 && tp.skipped[0].name === '작성 안내', [tp.activities.map(a => a.sheet), tp.skipped]);
  check('기본형 — 꼬리표 자, 부서·활동명·입력 영역·입력 경로·유의 사항을 다 읽는다',
    ta?.tags.join() === '자' && ta.dept && ta.title && ta.area && ta.path && ta.note, ta);
  check('기본형 — 기재 문안 「기재 내용」, 학생 글 「자기 평가서」, 기타 칸 없음, 예시 3줄',
    ta?.body === '기재 내용' && ta.self === '자기 평가서' && !ta.extra.length && ta.count === 3, ta);
  check('칸을 더한 형 — 꼬리표 개, 주제는 기타 칸, 학생 글 없음, 예시 2줄',
    tb?.tags.join() === '개' && tb.body === '기재 내용' && !tb.self && tb.extra.join() === '주제' && tb.count === 2, tb);
  const odd0 = P.sgbOddSheets(tp.activities);
  check('양식을 그대로 올리면 「예)」 예시 글이 남았다고 알린다(칸은 맞다)', odd0.length === 2
    && odd0.every(x => x.why.includes('예)')), odd0.map(x => x.why));
  const filled = tp.activities.map(a => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, typeof v === 'string' ? v.replace(/^예\) /, '') : v])));
  check('— 예시 글을 지우고 채우면 경고 없음', !P.sgbOddSheets(filled).length, P.sgbOddSheets(filled).map(x => x.why));
  check('예시 이름은 지어낸 것만', tp.students.every(x => ['김가람', '박나래', '최다온', '이보람'].includes(x.nm)), tp.students.map(x => x.nm));
  const tw = new ExcelJS.Workbook();
  await tw.xlsx.readFile(tf);
  const tws = tw.getWorksheet(ta.sheet);
  const tfm = P.sgbFormOf(tws, ta, 'act');
  check('양식 뜨기 — 머리 5행, 숨긴 A열은 학번(수식 값으로), 순번·학년·반·번호·성명·자기 평가서·기재 내용',
    tfm?.h === 5 && tfm.roles.join() === ',key,seq,g,c,n,nm,s,b', tfm?.roles);
  const hc = tws.getCell('C5');
  check('원래 양식 모양 — 파란 머리줄에 흰 굵은 돋움 10', hc.fill?.fgColor?.argb === BLUE && hc.font?.bold === true
    && hc.font?.name === '돋움' && hc.font?.size === 10 && hc.font?.color?.argb === 'FFFFFFFF', hc.style);
  check('원래 양식 모양 — 부서 이름 HY헤드라인M(B1:D1 병합), 안내 칸 이름 E:F 병합',
    tws.getCell('B1').font?.name === 'HY헤드라인M' && tfm.merges.includes('B1:D1') && tfm.merges.includes('E1:F1'), tfm.merges);
  check('원래 양식 모양 — A열 숨김, 자기 평가서 50 · 기재 내용 81, 가로 인쇄',
    tws.getColumn(1).hidden === true && tws.getColumn(7).width === 50 && tws.getColumn(8).width === 81 && tws.pageSetup.orientation === 'landscape');
  const bc = tws.getCell('H6');
  check('본문 글꼴 돋움 10, 글 칸은 줄바꿈', bc.font?.name === '돋움' && bc.font?.size === 10 && bc.alignment?.wrapText === true, bc.style);
  const guide = [];
  tw.getWorksheet('작성 안내').eachRow(r => guide.push(String(r.getCell(1).value || '')));
  const g = guide.join('\n');
  check('작성 안내 — 차수를 붙이지 않음 · 회차는 괄호 안 · 앱에서 바로 올리는 법', g.includes('차수(-1차 · -2차)를 붙이지 않습니다')
    && g.includes('강연(1차)') && g.includes('📤 엑셀 올리기') && g.includes('확인할 시트'), g.slice(0, 200));
}

// ── 3. 화면 ──
console.log('\n[화면]');
const ORIGIN = 'https://kyunghwanp.github.io';
const STUB = {
  'firebase-app.js': 'export function initializeApp(){ return {}; }',
  'firebase-auth.js': `
    const u = window.__TEST_EMAIL__ ? { email: window.__TEST_EMAIL__, getIdToken: async () => 'tok' } : null;
    const auth = { currentUser: u };
    export function getAuth(){ return auth; }
    export function onAuthStateChanged(a, cb){ setTimeout(() => cb(a.currentUser), 0); return () => {}; }
    export function setPersistence(){ return Promise.resolve(); }
    export class GoogleAuthProvider {}
    export function signInWithPopup(){ return Promise.reject(new Error('no')); }
    export const indexedDBLocalPersistence = {}, browserLocalPersistence = {};`,
  'firebase-firestore.js': `
    const fs = () => (window.__FS__ = window.__FS__ || {});
    const ops = () => (window.__OPS__ = window.__OPS__ || { get: 0, set: 0, del: 0, w: [], r: [] });
    const rec = (k, ref) => { const o = ops(); if (k === 's') o.set++; else o.del++; (o.w = o.w || []).push([k, ref]); };
    const clone = v => JSON.parse(JSON.stringify(v));
    export function getFirestore(){ return {}; }
    export function doc(db, c, id){ return c + '/' + id; }
    export async function getDoc(ref){ if (window.__FAIL_GET__?.(ref)) throw new Error('읽기 실패(시험)'); const o = ops(); o.get++; (o.r = o.r || []).push(ref); const d = fs()[ref]; return { exists: () => !!d, data: () => d && clone(d) }; }
    // { merge: true } — Firestore 처럼 안쪽 묶음(map)까지 합친다(배열은 통째로 바꾼다)
    const deep = (a, b) => { for (const [k, v] of Object.entries(b)) a[k] = v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) ? deep(a[k], v) : v; return a; };
    // 지켜보기(onSnapshot) — 처음 한 번, 그리고 쓸 때마다 그 자리에서 알린다(실제 Firestore 도 이 창의 쓰기는 서버 답을 기다리지 않고 바로 알린다).
    // 지켜보기도 읽기로 센다(다른 반 문서를 지켜보지 않는지 같이 본다)
    const subs = {};
    const snap = ref => { const d = fs()[ref]; return { exists: () => !!d, data: () => d && clone(d), metadata: { hasPendingWrites: false } }; };
    const ping = ref => { for (const fn of [...(subs[ref] || [])]) fn(snap(ref)); };
    export function onSnapshot(ref, next){
      const o = ops(); o.get++; (o.r = o.r || []).push(ref);
      (subs[ref] = subs[ref] || []).push(next);
      setTimeout(() => { if ((subs[ref] || []).includes(next)) next(snap(ref)); }, 0);
      return () => { subs[ref] = (subs[ref] || []).filter(f => f !== next); };
    }
    // 다른 창·다른 선생님이 쓴 것처럼(검사가 부른다) · 지켜보는 수
    window.__fsRemote = (ref, data) => { fs()[ref] = deep(fs()[ref] || {}, clone(data)); ping(ref); };
    window.__fsSubs = ref => (subs[ref] || []).length;
    // 같은 브라우저의 다른 창(본 창 + 「↗ 새 창」)과 Firestore 를 나눠 쓴다 — __FS_SHARE__ 일 때만(그 밖의 검사는 창마다 따로)
    const bc = window.__FS_SHARE__ ? new BroadcastChannel('fs') : null;
    if (bc) bc.onmessage = e => { const { ref, data, merge, del } = e.data;
      if (del) delete fs()[ref]; else fs()[ref] = merge && fs()[ref] ? deep(fs()[ref], data) : data; ping(ref); };
    export async function setDoc(ref, data, opt){ rec('s', ref); fs()[ref] = opt && opt.merge && fs()[ref] ? deep(fs()[ref], clone(data)) : clone(data);
      bc?.postMessage({ ref, data: clone(data), merge: !!(opt && opt.merge) }); ping(ref); }
    export async function deleteDoc(ref){ rec('d', ref); delete fs()[ref]; bc?.postMessage({ ref, del: true }); ping(ref); }
    // 트랜잭션 — 한 탭 안에서는 차례로 도니 읽고 쓰기만 흉내 낸다
    export async function runTransaction(db, fn){
      return fn({ get: async ref => getDoc(ref), set(ref, d){ rec('s', ref); fs()[ref] = clone(d); ping(ref); }, delete(ref){ rec('d', ref); delete fs()[ref]; ping(ref); } });
    }
    export function writeBatch(){
      const q = [];
      return { set(ref, d){ q.push(['s', ref, clone(d)]); }, delete(ref){ q.push(['d', ref]); },
        async commit(){ for (const [k, ref, d] of q){ rec(k, ref); if (k === 's') fs()[ref] = d; else delete fs()[ref]; ping(ref); } } };
    }
    // 컬렉션 훑기(올리기 복구가 서버 문서를 전부 읽는다) — 문서 id 차례 · limit · startAfter.
    // __SCAN_CACHE__ 면 「캐시에서 온 답」(fromCache) — 앱이 덜 읽은 것으로 보고 복구를 멈춰야 한다
    export function collection(db, c){ return { c }; }
    export function documentId(){ return '__name__'; }
    export function orderBy(f){ return { orderBy: f }; }
    export function limit(n){ return { limit: n }; }
    export function startAfter(d){ return { after: d.id }; }
    export function query(col, ...cs){ return Object.assign({ c: col.c }, ...cs); }
    export async function getDocsFromServer(q){
      const o = ops(); o.get++; (o.r = o.r || []).push(q.c + '/*');
      if (window.__SCAN_CACHE__) return { docs: [], metadata: { fromCache: true } };
      const ids = Object.keys(fs()).filter(k => k.startsWith(q.c + '/')).map(k => k.slice(q.c.length + 1)).sort();
      const from = q.after == null ? 0 : ids.findIndex(i => i > q.after);
      const pick = (from < 0 ? [] : ids.slice(from)).slice(0, q.limit || 1e9);
      return { docs: pick.map(id => ({ id, data: () => clone(fs()[q.c + '/' + id]) })), metadata: { fromCache: false } };
    }`,
};
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
let STORE = {};   // 문맥이 바뀌어도(다른 사람으로 열어도) 같은 Firestore 를 보게
async function openAs(email, { width = 1100, blockExcel = false, share = false, framed = false, mobile = false, home = false } = {}) {
  const ctx = await b.newContext({ viewport: { width, height: 900 }, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.route(ORIGIN + '/test/saenggibu.html*', r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HTML }));
  await ctx.route(ORIGIN + '/test/favicon-32.png', r => r.fulfill({ status: 404, body: '' }));
  await ctx.route('https://www.gstatic.com/firebasejs/**', r =>
    r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB[r.request().url().split('/').pop()] || '' }));
  // 서식 도구(ExcelJS)는 jsDelivr 가 먼저, cdnjs 가 예비. blockExcel 이면 둘 다 막는다(못 받았을 때)
  const ej = r => blockExcel ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ status: 200, contentType: 'text/javascript', body: EXCELJS });
  await ctx.route('https://cdn.jsdelivr.net/**', ej);
  await ctx.route('https://cdnjs.cloudflare.com/**', r => r.request().url().includes('exceljs') ? ej(r)
    : r.fulfill({ status: 200, contentType: 'text/javascript', body: XLSXJS }));
  // 고화질 사진 — 1-1-1 만 있다(나머지는 404 → 작은 사진 그대로)
  await ctx.route('https://teacher-api.pkh910518.workers.dev/**', r => /g=1&r=1&n=1\b/.test(r.request().url())
    ? r.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from(PNG.split(',')[1], 'base64') })
    : r.fulfill({ status: 404, body: '' }));
  await ctx.route('https://fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await ctx.route('https://fonts.gstatic.com/**', r => r.abort());
  // 맞춤법 검사기 — 가짜 화면(앱은 띄우기만 하고 그 안을 읽거나 보내지 않는다)
  await ctx.route('https://nara-speller.co.kr/**', r => {
    const q = r.request(), got = q.method() === 'POST' ? new URLSearchParams(q.postData() || '').get('text1') || '' : null;
    return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: got === null
      ? '<!doctype html><meta charset="utf-8"><title>검사기</title><textarea id="text1"></textarea><button>검사하기</button>'
      : `<!doctype html><meta charset="utf-8"><title>검사 결과</title><div id="tdCorrection1stBox"></div><button id="btnOrgCopy">결과 복사하기</button><script>document.getElementById('tdCorrection1stBox').textContent = ${JSON.stringify(got).replace(/</g, '\\u003c')};</script>` });
  });
  await ctx.addInitScript(([e, store, share]) => {
    window.__TEST_EMAIL__ = e; window.__FS__ = store; window.__FS_SHARE__ = share;
    navigator.clipboard.writeText = async t => { window.__copied = t; };
    // 내려받을 때 붙인 파일 이름 — Playwright 의 Chromium 은 한글 이름을 'download' 로 바꿔 버려서 여기서 본다
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { if (this.download) window.__dlName = this.download; return click.call(this); };
  }, [email, STORE, share]);
  // framed — 앱처럼 바깥 창(index.html 흉내) 안의 iframe 으로 띄운다. 바깥 창은 받은 알림을 window.__got 에 모은다.
  // framed: 'app' 이면 지금 앱처럼 대답도 한다(다 뜨면·전체화면을 바꾸면 상태, 설명서는 「열었다」). true 는 대답 없는 예전 앱
  const ANSWER = 'var on=false,f=document.getElementById("f"),tell=d=>f.contentWindow.postMessage(d,location.origin);'
    + 'addEventListener("message",e=>{if(e.origin!==location.origin||e.source!==f.contentWindow)return;var t=e.data&&e.data.type;'
    + 'if(t==="sgb-ready")tell({type:"sgb-full-state",on:on});else if(t==="sgb-full"){on=!!e.data.on;tell({type:"sgb-full-state",on:on});}'
    + 'else if(t==="sgb-manual")tell({type:"sgb-manual-open"});});';
  if (framed) await ctx.route(ORIGIN + '/test/sgb-parent.html', r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8',
    body: '<!doctype html><meta charset="utf-8"><body style="margin:0"><iframe id="f" src="saenggibu.html?in=1" style="width:100%;height:880px;border:0"></iframe>'
      + '<script>window.__got=[];addEventListener("message",e=>{if(e.origin===location.origin)window.__got.push(e.data)});' + (framed === 'app' ? ANSWER : '') + '</' + 'script>' }));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(ORIGIN + (framed ? '/test/sgb-parent.html' : '/test/saenggibu.html?in=1'));
  page.errors = errors;
  if (!home) await skipHome(page, framed);
  return page;
}
// 첫 화면(안내판, 2026-12-01) — 열면 먼저 뜬다. 안내판을 보는 검사(home: true)가 아니면 예전처럼 지난번 곳(「이어서 보기」)이나
// 학생별(「학생별로 보기」 — 처음 연 기기)로 넘어간다. 자료가 없거나 로그인 전이면 안내판이 없다
async function skipHome(page, framed){
  const fr = framed ? await (await page.waitForSelector('#f')).contentFrame() : page;
  const ok = await fr.waitForFunction(() => document.getElementById('home')
    || (document.getElementById('body') && !/불러오는 중/.test(document.getElementById('body').textContent))
    || getComputedStyle(document.getElementById('gate')).display !== 'none', null, { timeout: 8000 }).then(() => true).catch(() => false);
  if (!ok || !(await fr.$('#home'))) return;
  await fr.click(await fr.$('#home [data-go="resume"]') ? '#home [data-go="resume"]' : '#home [data-go="stu"]');
}
const keep = async page => { STORE = await page.evaluate(() => window.__FS__); };
// 자료 문서 쓰기만 — 잠금(saenggibu/lock)·올린 기록(saenggibu/log)·덜 끝난 표시(saenggibu/dirty)는 빼고 센다
const dataOps = o => { const w = (o.w || []).filter(([, r]) => !/^saenggibu\/(lock|log|dirty)$/.test(r));
  return { set: w.filter(([k]) => k === 's').length, del: w.filter(([k]) => k === 'd').length }; };
// 요소가 없으면 빈 글자(흐름이 틀어져도 멈추지 말고 ❌ 로)
const txt = async (p, sel) => (await p.$(sel)) ? p.textContent(sel) : '';
// 눈 확인용 캡처 — SGB_SHOTS=<폴더> 를 주면 그때만 찍는다(검사 결과에는 영향 없음)
const shot = async (p, sel, name) => { if (!process.env.SGB_SHOTS) return;
  const el = await p.$(sel); if (el) await el.screenshot({ path: path.join(process.env.SGB_SHOTS, name + '.png') }); };
// 설명서용 — 찍을 곳에 주황 테두리와 번호(①②…)를 얹어 찍고 걷어 낸다. clip 을 주면 그 사각형만(화면 좌표)
const markShot = async (p, sel, name, marks, clip = null) => { if (!process.env.SGB_SHOTS) return;
  await p.evaluate(ms => ms.forEach(([s, n]) => {
    const el = document.querySelector(s); if (!el || !el.getClientRects().length) return;
    const r = el.getBoundingClientRect(), b = document.createElement('div'), c = document.createElement('div');
    b.className = '__mk';
    Object.assign(b.style, { position: 'fixed', left: r.left - 4 + 'px', top: r.top - 4 + 'px', width: r.width + 8 + 'px', height: r.height + 8 + 'px',
      border: '3px solid #F97316', borderRadius: '9px', zIndex: 2147483647, pointerEvents: 'none' });
    c.textContent = n;
    Object.assign(c.style, { position: 'absolute', left: '-4px', top: '-4px', transform: 'translate(-40%,-40%)', width: '26px', height: '26px', borderRadius: '50%',
      background: '#F97316', color: '#fff', font: '800 15px/26px sans-serif', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,.3)' });
    b.appendChild(c); document.body.appendChild(b);
  }), marks);
  if (clip) await p.screenshot({ path: path.join(process.env.SGB_SHOTS, name + '.png'), clip });
  else await shot(p, sel, name);
  await p.evaluate(() => document.querySelectorAll('.__mk').forEach(x => x.remove()));
};
const rectOf = (p, sel) => p.$eval(sel, el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; });
const ADMIN = 'pkh910518@yeungnam.hs.kr', KIM = 'kim@yeungnam.hs.kr', LEE = 'lee@yeungnam.hs.kr';
const ADMIN_E = ADMIN;

// 3-0 칸 이름이 안 맞는 시트 — 올리기 전에 알린다(쓰지 않고 닫는다)
STORE = { 'students/main': { students: ROSTER } };
{
  const p = await openAs(ADMIN);
  await p.waitForSelector('#body .empty');
  await p.setInputFiles('#upFile', FILE_ODD);
  await p.waitForSelector('#upGo');
  const odd = (await p.$('#upOdd')) ? await p.textContent('#upOdd') : '';
  check('미리보기 — 기재 문안 칸을 못 찾은 시트를 알리고, 어떤 칸으로 읽었는지까지',
    odd.includes('확인할 시트 1개') && odd.includes('국어(이름 다른 칸)') && odd.includes('기재 문안 칸 없음') && odd.includes('작성할 글'), odd);
  check('— 칸이 맞는 시트는 경고에 안 든다', odd && !odd.includes('교무(정상)'), odd);
  await p.close();
}

// 3-0b 꼬리표 없는 시트·꼬리표와 입력 영역이 다른 시트 — 미리보기에서 알린다(쓰지 않고 닫는다)
{
  const hd = (title, area) => [['담임', null, '⊙ 활  동  명:', null, title], [null, null, '⊙ 입력 영역:', null, area], ['학년', '반', '번호', '성명', '기재 내용']];
  const fNo = await oneSheet('notag.xlsx', [['담임(행발)', [...hd('행동발달', '행동특성 및 종합의견'), [1, 1, 1, '김가람', '행특 문안.']]],
    ['<자>교무(어긋남)', [...hd('어긋난 꼬리표', '진로활동 특기사항'), [1, 1, 1, '김가람', '문안.']]]]);
  STORE = { 'students/main': { students: ROSTER } };
  const p = await openAs(ADMIN);
  await p.waitForSelector('#body .empty');
  await p.setInputFiles('#upFile', fNo);
  await p.waitForSelector('#upGo');
  const g = (await p.$('#upGuess')) ? await p.textContent('#upGuess') : '';
  check('미리보기 — 꼬리표 없는 시트를 입력 영역으로 읽었다고(담임(행발) → 행특)', g.includes('담임(행발)') && g.includes('행특'), g);
  const c = (await p.$('#upClash')) ? await p.textContent('#upClash') : '';
  check('미리보기 — 꼬리표와 입력 영역이 다른 시트를 알린다', c.includes('교무(어긋남)') && c.includes('진로활동'), c);
  await p.close();
}

// 3-1 처음 — 아무것도 없을 때(학교 명렬은 있다). 정하늘(1-1-3)은 편성표에만 있고 시트에는 없다
STORE = { 'students/main': { students: [...ROSTER, { grade: 1, room: 1, num: 3, name: '정하늘' }] }, 'studentPhotos/1-1': { photos: { 1: PNG }, updatedAt: 'v1' } };
{
  const p = await openAs(ADMIN);
  await p.waitForSelector('#body .empty');
  check('자료가 없으면 관리자에게 올리라고 안내', (await p.textContent('#body')).includes('엑셀 올리기'));
  // 양식 받기 — 엑셀 올리기 옆, 두 가지(기재 내용만 · 덧붙인 칸)
  check('「📄 양식 받기」 가 엑셀 올리기 옆에', await p.isVisible('#formDl') && await p.evaluate(() => document.getElementById('upBtn').nextElementSibling?.id === 'formDl'));
  await p.click('#formDl summary');
  const fdl = await p.$$eval('#formDl a', as => as.map(a => [a.getAttribute('href'), a.getAttribute('download'), a.textContent.trim()]));
  check('— 누르면 두 가지: 기재 내용만 / 추가 기재 칸 있는 것', fdl.length === 2 && fdl[0][0] === 'docs/saenggibu-form.xlsx' && fdl[1][0] === 'docs/saenggibu-form-extra.xlsx'
    && fdl.every(d => d[1].endsWith('.xlsx')) && fdl[0][2].includes('기재 내용') && fdl[1][2].includes('추가 기재 칸') && fdl[1][1].includes('추가 기재 칸'), fdl);
  check('— 파일이 실제로 있다', fdl.every(d => fs.existsSync(path.join(ROOT, d[0]))));
  // 오와 열 — 다른 단추와 같은 높이·같은 줄·같은 글꼴(선생님 지적 2026-10-28: 양식 받기만 아래로 처지고 얇았다)
  const al = await p.evaluate(() => ['upBtn', 'dlBtn', 'admBtn'].map(id => document.getElementById(id)).concat(document.querySelector('#formDl summary'))
    .filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      return { top: Math.round(r.top), h: Math.round(r.height), fw: cs.fontWeight, fs: cs.fontSize, lh: cs.lineHeight, ff: cs.fontFamily.slice(0, 20) }; }));
  check('— 양식 받기 단추가 다른 단추와 오와 열이 맞다(위치·높이·글꼴)', al.length >= 2 && al.every(x => x.top === al[0].top && x.h === al[0].h && x.fw === al[0].fw
    && x.fs === al[0].fs && x.ff === al[0].ff), al);
  if (process.env.SGB_SHOTS) await p.screenshot({ path: path.join(process.env.SGB_SHOTS, '9-form-dl.png'), clip: { x: 0, y: 0, width: 1100, height: 260 } });
  await p.click('#body');
  check('— 바깥을 누르면 닫힌다', !(await p.$eval('#formDl', d => d.open)));
  check('관리자에게만 올리기 단추', await p.isVisible('#upBtn'));

  await p.setInputFiles('#upFile', FILE1);
  await p.waitForSelector('#upGo');
  const panel = await p.textContent('#upPanel');
  check('올리기 전 미리보기 — 활동 6 · 창체 일정 1 · 학생 수', /활동 시트 6개/.test(panel) && /창체 일정 1개/.test(panel)
    && panel.includes(`학생 ${parsed.students.length}명`), panel.slice(0, 200));
  check('미리보기에 건너뛴 시트와 까닭', panel.includes('학생 개인별 조회') && panel.includes('숨긴 시트'));
  check('미리보기 — 반·번호·이름 확인 3건', (await p.textContent('#upMis')).includes('확인 3건') && (await p.textContent('#upMis')).includes('2-1-2'));
  check('처음 올릴 때 — 전부 「새로 추가」, 물어볼 것 없음', panel.includes('새로 추가 7') && !(await p.$('#upMissing')), panel.slice(0, 300));
  check('원본 양식도 함께 — 7/7 시트', panel.includes('원본 양식 7/7'), panel.slice(0, 300));
  check('칸이 다 맞으면 「확인할 시트」 경고 없음(봉사 누가기록은 문안 칸이 원래 없어 뺀다)', !(await p.$('#upOdd')));
  check('미리보기 — 새 시트마다 어느 칸을 무엇으로 읽었는지', (await p.textContent('#upAdded')).includes('기재 문안 「기재 내용」 / 학생 글 「자기 평가서」'),
    (await p.textContent('#upAdded')).slice(0, 300));
  await p.click('#upGo');
  await p.waitForFunction(() => document.getElementById('upPanel').textContent.includes('올렸습니다'));
  const fsKeys = await p.evaluate(() => Object.keys(window.__FS__));
  check('목록·지문·학생·활동 문서가 저장된다', fsKeys.includes('saenggibu/meta') && fsKeys.includes('saenggibu/manifest')
    && fsKeys.includes('saenggibuStu/1-1-1') && fsKeys.some(k => k.startsWith('saenggibuAct/')), fsKeys);
  const meta = await p.evaluate(() => window.__FS__['saenggibu/meta']);
  check('목록에 파일 이름·올린 사람·시각', meta.file === path.basename(FILE1) && meta.by === ADMIN && !!meta.at);
  check('활동마다 어느 파일에서 왔는지', meta.activities.every(a => a.file === path.basename(FILE1)));
  check('양식 문서 7개(saenggibu/fmt-…)', fsKeys.filter(k => k.startsWith('saenggibu/fmt-')).length === 7);
  check('관리자에게 「엑셀로 받기」', await p.isVisible('#dlBtn'));
  check('목록에 어긋난 줄 3건이 남는다', (meta.mismatch || []).length === 3);
  check('「⚠ 확인 필요 3」 탭이 생긴다', await p.isVisible('#chkTab') && (await p.textContent('#chkTab')).includes('3'));
  await p.click('#chkTab');
  await p.waitForSelector('table.chk');
  const chk = await p.textContent('#body');
  check('확인 필요 — 시트별로, 학번·엑셀 이름·명렬 이름·내용', chk.includes(robot.sheet) && chk.includes('최다온') && chk.includes('명렬에 없는 학번')
    && (await p.$$('table.chk tbody tr')).length === 3);
  check('확인 필요 표의 이름도 글자로만', await p.evaluate(() => window.__xss === undefined));
  await p.click('#views button[data-view="stu"]');

  // 엑셀로 받기 — 내려받은 파일을 열어 본다
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#dlBtn')]);
  const dlName = await p.evaluate(() => window.__dlName);
  check('파일 이름 — 학교생활기록부 기재 보조자료_날짜.xlsx(선생님 2026-12-02)', /^학교생활기록부 기재 보조자료_\d{4}-\d{2}-\d{2}\.xlsx$/.test(dlName), dlName);
  const out = new ExcelJS.Workbook();
  await out.xlsx.readFile(await dl.path());
  const names = out.worksheets.map(w => w.name);
  check('시트 — 원래 이름, 목차가 맨 앞 · 그다음 창체 일정(영역 차례)', names.length === 8 && names[0] === '목차' && names[1] === sch.sheet && names.includes(robot.sheet), names);
  check('시트 탭 색은 영역 색(원본의 노랑 대신 — 영역별로 통일) · 목차는 짙은 회색', out.getWorksheet(robot.sheet).properties.tabColor?.argb === P.SGB_XL_GROUPS[P.sgbXlGroup('act', robot.tags)].c
    && out.getWorksheet('목차').properties.tabColor?.argb === 'FF374151', [robot.tags, out.getWorksheet(robot.sheet).properties.tabColor]);
  check('원본 줄 높이 그대로(120)', out.getWorksheet(robot.sheet).getRow(6).height === 120);
  check('활동 시트 — 표시해 둔 칸은 받아도 빨강 · 굵게(글꼴은 돋움 10), 다른 칸은 검정', out.getWorksheet(robot.sheet).getCell('H7').font?.color?.argb === 'FFFF0000'
    && out.getWorksheet(robot.sheet).getCell('H7').font?.bold === true && out.getWorksheet(robot.sheet).getCell('H7').font?.name === '돋움'
    && !out.getWorksheet(robot.sheet).getCell('H6').font?.color, out.getWorksheet(robot.sheet).getCell('H7').font);
  {
    const sw = out.getWorksheet(sch.sheet);
    check('창체 일정 — 받아도 원본처럼 소계 줄만 노랑 · 굵게 · 아래 굵은 선, 빈 줄 병합(A5:D5), 다른 줄은 가는 테두리',
      sw.getCell('A9').fill?.fgColor?.argb === 'FFFFFF00' && sw.getCell('K9').font?.bold === true && sw.getCell('A9').border?.bottom?.style === 'medium'
      && !sw.getCell('A4').fill?.fgColor && sw.getCell('A4').border?.top?.style === 'thin' && (sw.model.merges || []).includes('A5:D5'),
      [sw.getCell('A9').fill, sw.getCell('A9').border, sw.model.merges]);
  }
  const toc = out.getWorksheet('목차');
  const tocTxt = []; toc.eachRow(r => tocTxt.push(r.values.join('|')));
  check('목차 — 활동마다 건수와 시트 이름', tocTxt.some(t => t.includes('진로탐색 로봇공학 캠프') && t.includes('|2|') && t.includes(robot.sheet)), tocTxt.slice(0, 5));
  const rw = out.getWorksheet(robot.sheet);
  check('원본 틀 — 머리 글꼴 HY헤드라인M 16, 병합 B1:D1', rw.getCell('B1').font?.name === 'HY헤드라인M' && rw.getCell('B1').font?.size === 16
    && (rw.model.merges || []).includes('B1:D1'), [rw.getCell('B1').font, rw.model.merges]);
  check('원본 틀 — 파란 머리줄, 숨긴 A열, 열 너비, 가로 인쇄', rw.getCell('C5').fill?.fgColor?.argb === BLUE && rw.getColumn(1).hidden
    && rw.getColumn(8).width === 81 && rw.pageSetup.orientation === 'landscape');
  check('자료 — 반·번호 순, 원본 칸 자리(B 순번 · F 성명 · H 기재 내용)', rw.getCell('B6').value === 1 && rw.getCell('F6').value === '김가람'
    && String(rw.getCell('H6').value).startsWith('로봇 코딩') && rw.getCell('F7').value === XSS, [rw.getCell('B6').value, rw.getCell('F6').value]);
  check('본문 글꼴은 돋움 10 으로 통일(원본 나눔고딕 14 → 돋움 10)', ['B6', 'F6', 'H6', 'H7'].every(a => rw.getCell(a).font?.name === '돋움' && rw.getCell(a).font?.size === 10),
    rw.getCell('H6').font);
  check('본문 테두리·줄바꿈은 원본대로', rw.getCell('H6').border?.left?.style === 'thin' && rw.getCell('H6').alignment?.wrapText === true);
  check('수학 — 학년반번호 칸에 10101', out.getWorksheet(math.sheet).getCell('A4').value === '10101');
  check('이름 없는 숨긴 학번 칸도 채운다(로봇 A6 = 10101)', rw.getCell('A6').value === '10101');
  check('창체 일정 시트 — 표 그대로', out.getWorksheet(sch.sheet).getCell('K4').value === '도서관 활용교육');
  check('창체 일정 엑셀은 원본 그대로(소계 줄도)', out.getWorksheet(sch.sheet).getCell('A8').value === '3월 소계');

  // 학생별
  await p.waitForSelector('#stus .stu');
  await p.waitForFunction(() => { const n = document.querySelector('#stus .stu[data-n="1"] .fresh'); return !!n; }, null, { timeout: 8000 }).catch(() => {});
  check('명단 칩 — 방금 올라온 자료가 있는 학생 이름 옆에 「NEW」, 자료 없는 학생(3번)은 없음, 반 목록에는 칩 없음(선생님 2026-12-02 「학생 이름 옆에」)',
    !(await p.$('#clsPane .fresh')) && (await txt(p, '#stus .stu[data-n="1"] .fresh.new')) === 'NEW' && !(await p.$('#stus .stu[data-n="3"] .fresh')),
    await p.$$eval('#stus .stu', bs => bs.map(b => b.textContent.replace(/\s+/g, ' ').trim())));
  check('학생별 — 1학년 1반이 먼저, 번호·이름·자료 건수', (await p.$$eval('#stus .stu', bs => bs.map(x => [...x.children].filter(c => c.tagName !== 'IMG' && !c.classList.contains('fresh')).map(c => c.textContent).join('/')))).join('|') === '1/김가람/3|2/최다온/⚠/1|3/정하늘',
    await p.$$eval('#stus .stu', bs => bs.map(x => x.textContent)));
  check('반 목록 — 처음엔 보고 있는 학년(1)만 펼침', await p.isVisible('.cls-pc .cl-list[data-g="1"]') && !(await p.isVisible('.cls-pc .cl-list[data-g="3"]')));
  await p.click('.cls-pc .cl-grade[data-g="3"]');
  check('학년 머리를 누르면 펼친다', await p.isVisible('.cls-pc .cl-list[data-g="3"]') && (await p.textContent('.cls-pc .cl-grade[data-g="3"]')).includes('▾'));
  await p.click('.cls-pc .cl-grade[data-g="1"]');
  check('다시 누르면 접는다(보던 반이 있는 학년도)', !(await p.isVisible('.cls-pc .cl-list[data-g="1"]')) && (await p.textContent('.cls-pc .cl-grade[data-g="1"]')).includes('▸'));
  await p.click('.cls-pc .cl-grade[data-g="1"]');
  check('반 목록 — 학년 머리와 반별 학생 수', (await p.textContent('#clsPane')).includes('1학년') && (await p.$eval('#clsPane .cl-item.on', el => { const c = el.cloneNode(true); c.querySelectorAll('.fresh').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ''); })) === '1반3');
  check('이름에 섞인 태그는 글자로만 — 실행되지 않는다', await p.evaluate(() => window.__xss === undefined));
  await p.click('#stus .stu[data-n="3"]');
  await p.waitForFunction(() => document.getElementById('stuOut').textContent.includes('자료가 없습니다'));
  check('편성표에만 있는 학생도 고를 수 있다 — 「자료가 없습니다」', true);
  await p.click('#stus .stu[data-n="1"]');
  await p.waitForSelector('#stuOut .card');
  const shownCards = () => p.evaluate(() => [...document.querySelectorAll('#stuOut .card')].filter(c => !c.closest('.vol-split')).length);
  check('학생 1-1-1 — 카드 3장(로봇·수학·봉사활동 누가기록 표)', await shownCards() === 3);
  // 명단에는 사진 없이 — 사진 때문에 줄이 높아져 반 전체가 한눈에 안 보였다(선생님 요청 2026-10-28). 사진은 상세에만
  const rows = await p.$$eval('#stus .stu', bs => ({ img: bs.some(b => b.querySelector('img')), h: Math.max(...bs.map(b => b.getBoundingClientRect().height)) }));
  check('명단에는 사진 없이, 줄 높이 낮게', !rows.img && rows.h <= 46, rows);
  await p.waitForFunction(() => document.getElementById('sPhoto')?.src.startsWith('blob:'));
  check('상세 사진 — 작은 사진 뒤 고화질(워커)로 바꿔 끼운다', await p.isVisible('#sPhoto'));
  await p.click('#sPhoto');
  check('사진을 누르면 크게, 이름·학년반번호', await p.isVisible('#zoom') && (await p.textContent('#zoomCap')).includes('김가람 · 1학년 1반 1번'));
  await p.click('#zoom');
  check('다시 누르면 닫힌다', !(await p.isVisible('#zoom')));
  check('학생별 카드에도 유의 사항(로봇)', await p.$$eval('#stuOut .card', cs => cs.some(c => c.textContent.includes('진로탐색 로봇공학 캠프') && c.querySelector('.note')?.textContent.includes('담임 교사가 최종 수정'))));
  const grps = await p.$$eval('#stuOut .grp', gs => gs.map(g => g.textContent.replace(/\s+/g, ' ').trim()));
  check('입력 영역별 묶음 — 자율·진로가 앞, 누가기록이 뒤', grps.length === 2 && grps[0].includes('자율') && grps[0].includes('진로')
    && grps[1].includes('누가기록'), grps);
  check('봉사활동 누가기록은 맨 아래(행특 · 다른 카드보다 뒤) — 선생님 2026-12-02', await p.evaluate(() => {
    const v = document.querySelector('#stuOut .card.vol'), gs = [...document.querySelectorAll('#stuOut .grp')];
    const cards = [...document.querySelectorAll('#stuOut .card[data-a]')].filter(c => !c.closest('.vol-split'));
    return !!v && gs.at(-1).classList.contains('grp-vol') && cards.every(c => c.compareDocumentPosition(v) & Node.DOCUMENT_POSITION_FOLLOWING); }));
  await p.click('#stuOut .card [data-copy]');
  check('복사 — 기재 문안이 그대로', await p.evaluate(() => window.__copied) === '로봇 코딩 캠프에 참여하여 센서 제어를 익힘.');
  // 나이스 바이트 — 카드에 글자 수와 같이, 묶음 머리에 문안 합계(한도는 영역 하나일 때만)
  const robotB = [...'로봇 코딩 캠프에 참여하여 센서 제어를 익힘.'].reduce((n, ch) => n + (ch.charCodeAt(0) < 128 ? 1 : 3), 0);
  const tools1 = await p.$$eval('#stuOut .card .tools', ts => ts.map(t => t.textContent.replace(/\s+/g, ' ')));
  check(`카드 — 「25자 · ${robotB}바이트」`, tools1.some(t => t.includes('25자') && t.includes(`${robotB}바이트`)), tools1);
  const g1 = await p.$$eval('#stuOut .grp', gs => gs.map(g => g.textContent.replace(/\s+/g, ' ').trim()));
  check('묶음 머리 — 영역 · 건수만(「문안 합계」 는 뺐다 — 선생님 2026-12-02)', g1[0].includes('건') && !g1[0].includes('합계') && !g1[0].includes('바이트'), g1);
  await p.evaluate(() => { window.__copied = ''; });
  await p.click('#stuOut .card .body');
  check('문안 상자를 눌러도 복사된다', await p.evaluate(() => window.__copied) === '로봇 코딩 캠프에 참여하여 센서 제어를 익힘.');
  check('학생 글(자기 평가서)은 접어 둔다', (await p.$$('#stuOut details.self')).length >= 1 && !(await p.isVisible('#stuOut details.self .txt')));
  {
    // 학생 글도 문안처럼 눌러서 복사(선생님 2026-12-02)
    const sd = '#stuOut .card details.self';
    await p.click(`${sd} > summary`);
    await p.evaluate(() => { window.__copied = ''; });
    await p.click(`${sd} .self-txt`);
    check('학생 글 — 펼친 글 상자를 누르면 복사된다', await p.evaluate(() => window.__copied) === '로봇에 관심이 있어 참여함.', await p.evaluate(() => window.__copied));
    await p.evaluate(() => { window.__copied = ''; });
    await p.click(`${sd} [data-copy-self]`);
    check('— 「📋 복사」 단추로도, 글자 수 · 바이트도 보인다', await p.evaluate(() => window.__copied) === '로봇에 관심이 있어 참여함.'
      && (await txt(p, `${sd} .tools`)).includes('자 ·') && (await txt(p, `${sd} .tools`)).includes('바이트'), await txt(p, `${sd} .tools`));
    await p.click(`${sd} > summary`);
    await p.mouse.move(0, 0);                       // 단추 위에 마우스가 남으면 아래 색 검사가 「올려 둔 색」 을 본다
  }
  {
    // 학생별 보조자료 인쇄(선생님 2026-12-02) — 이 학생만 / 반 전체, 기재 내용만(유의 사항 빼고), 학생 글은 고를 때만
    await p.evaluate(() => { window.__printed = []; window.print = () => window.__printed.push(document.getElementById('printArea').innerHTML); });
    const got = () => p.evaluate(() => { const box = document.createElement('div'); box.innerHTML = window.__printed.at(-1) || '';
      return { pages: box.querySelectorAll('.pr-page:not(.pr-blank)').length, names: [...box.querySelectorAll('.pr-nm')].map(x => x.textContent),
        doc: box.querySelector('.pr-doc b')?.textContent, grps: [...box.querySelectorAll('tr.sp-grp b')].map(x => x.textContent),
        acts: [...box.querySelectorAll('tr.sp-act .pr-sh b')].map(x => x.textContent), text: box.textContent }; });
    await p.click('#stuPrint > summary');
    check('인쇄 메뉴 — 「무엇을 인쇄할까요?」(테두리 단추 둘) · 「설정」(회색 상자 안 고르기 둘)로 나눈다(선생님 2026-12-02 「경계가 없어 헷갈림」)',
      (await p.$$eval('#stuPrint .pm-h', hs => hs.map(h => h.textContent))).join() === '무엇을 인쇄할까요?,설정'
      && (await p.$$('#stuPrint button.pm-go')).length === 2 && (await p.$$('#stuPrint .pm-opts input[type="checkbox"]')).length === 2);
    await shot(p, '#stuPrint .form-dl-menu', '19-stu-print-menu');
    await p.click('#stuPrint [data-sp="one"]');
    await p.waitForFunction(() => (window.__printed || []).length === 1);
    const one = await got();
    check('🖨 인쇄 → 이 학생 — 한 장, 이름 · 「생기부 보조자료 · 기재 내용」, 영역 머리 줄과 활동마다 기재 내용',
      one.pages === 1 && one.names[0] === '김가람' && one.doc.includes('보조자료') && one.grps.length > 0 && one.acts.includes('진로탐색 로봇공학 캠프')
      && one.text.includes('로봇 코딩 캠프에 참여하여 센서 제어를 익힘.'), one);
    check('— 유의 사항 · 학생 글은 빼고 깔끔하게(학생 글은 고를 때만)', !one.text.includes('담임 교사가 최종 수정') && !one.text.includes('유의 사항') && !one.text.includes('로봇에 관심이 있어 참여함.'), one.text.slice(0, 300));
    await p.click('#stuPrint > summary');
    await p.check('#spSelf');
    await p.click('#stuPrint [data-sp="one"]');
    await p.waitForFunction(() => (window.__printed || []).length === 2);
    const one2 = await got();
    check('— 「학생 글도 인쇄」 를 켜면 학생 글(자기 평가서)도, 그 선택은 기억한다', one2.text.includes('자기 평가서') && one2.text.includes('로봇에 관심이 있어 참여함.')
      && await p.evaluate(() => JSON.parse(localStorage.getItem('ynhs-sgb')).prSelf === true), one2.text.slice(0, 300));
    await p.click('#stuPrint > summary');
    await p.uncheck('#spSelf');
    await p.click('#stuPrint [data-sp="all"]');
    await p.waitForFunction(() => (window.__printed || []).length === 3);
    const all = await got();
    check('— 반 전체 인쇄: 학생마다 따로, 보조자료가 없는 학생(정하늘)은 빼고', all.pages === 2 && all.names.join() === '김가람,최다온', all.names);
    if (process.env.SGB_SHOTS){
      await p.evaluate(h => { document.getElementById('printArea').innerHTML = h; }, await p.evaluate(() => window.__printed[1]));
      await p.pdf({ path: path.join(process.env.SGB_SHOTS, '19-stu-print.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
    }
    await p.evaluate(() => { document.getElementById('printArea').innerHTML = ''; });   // 인쇄를 흉내 내 afterprint 가 안 온다 — 뒤 검사의 표 세기에 섞이지 않게 비운다
  }
  check('— 「… 보기」 는 눈에 띄는 옅은 파랑 알약 단추(선생님 2026-12-01)', await p.$eval('#stuOut details.self > summary', el => {
    const c = getComputedStyle(el); return c.backgroundColor === 'rgb(234, 245, 255)' && c.color === 'rgb(0, 112, 204)' && parseFloat(c.borderTopLeftRadius) > 20; }));
  const vcard = await p.$$eval('#stuOut .card', cs => cs.map(c => c.textContent).find(t => t.includes('헌혈')) || '');
  check('봉사처럼 기재 칸이 없으면 칸 이름과 값으로', vcard.includes('시작일자') && vcard.includes('2026.04.10.'), vcard);

  // 참여한 활동 목록 — 활동명 + 입력 영역(어디에 적을 수 있는지). 누르면 그 카드로(선생님 요청 2026-10-28)
  const actList = await p.evaluate(() => {
    const ids = [...new Set([...document.querySelectorAll('#stuOut .card[data-a]')].map(c => c.dataset.a))];
    const lis = [...document.querySelectorAll('#stuOut .s-acts li')];
    return { ids, got: lis.map(li => li.querySelector('[data-go]')?.dataset.go), tagged: lis.every(li => li.querySelector('.tag')),
      txt: lis.map(li => li.textContent.replace(/\s+/g, ' ').trim()) };
  });
  check('참여한 활동 — 카드의 활동이 하나씩 빠짐없이(봉사도)', actList.ids.length >= 3 && actList.got.length === actList.ids.length
    && actList.ids.every(id => actList.got.includes(id)), actList);
  check('참여한 활동 — 줄마다 입력 영역 칩', actList.tagged, actList.txt);
  check('참여한 활동 — 머리에 몇 개인지', (await p.textContent('#stuOut .s-acts-h')).includes(String(actList.ids.length)));
  const ph = await p.evaluate(() => { const r = document.getElementById('sPhoto').getBoundingClientRect(); return [r.width, r.height]; });
  check('상세 사진 — 조금 크게(120×160)', ph[0] === 120 && ph[1] === 160, ph);
  const narrow = await p.evaluate(() => { const s = document.querySelector('#stuOut .sheet').getBoundingClientRect(), l = document.querySelector('#stuOut .s-acts').getBoundingClientRect(),
    ph = document.getElementById('sPhoto').getBoundingClientRect(); return { inSheet: l.right <= s.right + 1 && l.left >= ph.right, top: l.top < ph.bottom + 200 }; });
  check('좁은 화면 — 목록은 이름 아래, 사진 옆 빈자리', narrow.inSheet && narrow.top, narrow);
  const goTo = async sel => {
    await p.evaluate(() => { document.getElementById('stuOut').scrollTop = 0; });
    await p.click(sel);
    await p.waitForTimeout(700);
  };
  // 맨 끝 일반 카드(봉사 표 아래) — 내려가야 보이는 것
  const mathId = await p.$$eval('#stuOut .card[data-a]', cs => cs.filter(c => !c.closest('.vol-split')).at(-1)?.dataset.a);
  await goTo(`#stuOut .s-acts [data-go="${mathId}"]`);
  check('목록에서 누르면 그 카드가 위로', await p.evaluate(id => { const c = document.querySelector(`#stuOut .card[data-a="${id}"]`).getBoundingClientRect(),
    o = document.getElementById('stuOut').getBoundingClientRect(); return document.getElementById('stuOut').scrollTop > 0 && c.top >= o.top - 2 && c.top < o.top + 120; }, mathId));
  const volId = await p.$eval('#stuOut .vol-split .card[data-a]', c => c.dataset.a);
  await goTo(`#stuOut .s-acts [data-go="${volId}"]`);
  // 표가 맨 아래라 끝까지 내려가도 위에 닿지 않을 수 있다 — 끝까지 내려갔거나 위에 닿았으면 된다
  check('봉사 활동을 누르면 누가기록 표로(접힌 카드 말고)', await p.evaluate(() => { const e = document.getElementById('stuOut'), c = document.querySelector('#stuOut .card.vol').getBoundingClientRect(),
    o = e.getBoundingClientRect(); return e.scrollTop > 0 && c.top >= o.top - 2 && (c.top < o.top + 120 || e.scrollTop >= e.scrollHeight - e.clientHeight - 1); }));
  // FHD — 오른쪽 빈자리에 목록, 내려도 따라온다
  await p.setViewportSize({ width: 1920, height: 1000 });
  await p.evaluate(() => { document.getElementById('stuOut').scrollTop = 0; });
  const wide = await p.evaluate(() => { const s = document.querySelector('#stuOut .sheet').getBoundingClientRect(), l = document.querySelector('#stuOut .s-acts-in').getBoundingClientRect(),
    o = document.getElementById('stuOut').getBoundingClientRect(); return { right: l.left >= s.right, fits: l.right <= o.right, top: Math.abs(l.top - s.top) < 4 }; });
  check('FHD — 목록은 카드 오른쪽 빈자리, 화면 안에', wide.right && wide.fits && wide.top, wide);
  if (process.env.SGB_SHOTS) await shot(p, '#stuOut', '7-stu-acts-fhd');
  await p.evaluate(() => { const o = document.getElementById('stuOut'); o.scrollTop = o.scrollHeight; });
  check('FHD — 끝까지 내려도 목록이 보인다', await p.evaluate(() => { const l = document.querySelector('#stuOut .s-acts-in').getBoundingClientRect(),
    o = document.getElementById('stuOut').getBoundingClientRect(); return l.top >= o.top - 1 && l.top < o.top + 40; }));
  await p.setViewportSize({ width: 1100, height: 900 });
  if (process.env.SGB_SHOTS){ await p.evaluate(() => { document.getElementById('stuOut').scrollTop = 0; }); await shot(p, '#stuOut', '7-stu-acts-narrow'); }

  // 학번으로
  await p.fill('#hakbun', '30205');
  await p.press('#hakbun', 'Enter');
  await p.waitForFunction(() => document.querySelector('#stuOut .s-id')?.textContent.includes('30205'));
  const t3 = await p.textContent('#stuOut');
  check('사진이 없는 학생은 사진 칸 없이', !(await p.isVisible('#sPhoto')));
  // 머리 이름은 편성표 것(가짜 편성표엔 '박 나래' 로 띄어 적혀 있다)
  check('학번 30205 → 3학년 2반 5번, 이름은 편성표 것', t3.includes('3학년 2반 5번') && t3.includes('30205') && (await p.textContent('#stuOut .s-name')) === '박 나래');
  check('반 목록도 그 반으로 옮겨 간다', (await p.textContent('#clsPane .cl-item.on')).includes('2반') && (await p.textContent('.roster-head')).includes('3학년 2반'));
  check('활동명이 겹치면 시트 이름으로 가른다 [학급 임원]', t3.includes('학생회 임원') && t3.includes('[학급 임원]'));
  check('겹치지 않으면 시트 이름을 안 붙인다', !t3.includes('[수업량유연화]'));

  // 학번이 어긋난 자료 — 엑셀엔 2-1-1 이보람, 편성표엔 2-1-2 이보람(2-1-1 없음). 두 곳 다 보이고 원 자료를 적어 둔다
  const byHak = async h => { await p.fill('#hakbun', h); await p.press('#hakbun', 'Enter');
    await p.waitForFunction(h => document.querySelector('#stuOut .s-id')?.textContent.includes(h), h); };
  await byHak('20102');
  check('어긋남 — 이름이 같은 편성표 학생(2-1-2 이보람)에게도 보인다', (await p.textContent('#stuOut')).includes('학생회장으로'));
  check('어긋남 — 머리에 확인 필요 경고, 원 자료 「2-1-1 이보람」', (await p.textContent('#stuOut .s-warn')).includes('2-1-1 이보람'));
  await shot(p, '#stuOut', '8-mis-borrow');
  await shot(p, '#stuOut .card.vol', '8-mis-vol');
  const vmis = await p.$$eval('#stuOut .card.vol table.neis tbody tr', trs => trs.map(tr => ({ mis: tr.classList.contains('mis-row'),
    note: tr.querySelector('.row-mis')?.textContent || '', cp: tr.querySelector('td.c-content')?.dataset.cp })));
  check('어긋남 — 봉사 누가기록 표의 그 줄에도 경고와 원 자료', vmis.some(r => r.mis && r.note.includes('2-1-1 이보람')), vmis);
  check('어긋남 — 표의 칸 복사 값은 원래 내용만(경고 글 없이)', vmis.find(r => r.mis)?.cp === '도서관 정리', vmis);
  check('어긋남 — 카드에도 원 자료', await p.$$eval('#stuOut .card .mis-note', ns => ns.some(n => n.textContent.includes('2-1-1 이보람'))));
  await byHak('20101');
  check('어긋남 — 적힌 번호(2-1-1, 편성표에 없음)에도 보이고 「편성표에 없는 번호 · 이보람은 2-1-2」', await p.$$eval('#stuOut .card .mis-note',
    ns => ns.some(n => n.textContent.includes('편성표에 없는 번호') && n.textContent.includes('2-1-2'))));
  await shot(p, '#stuOut', '8-mis-own');
  await byHak('10102');
  check('어긋남 — 이름이 다른 줄: 「편성표의 1-1-2는 최다온」, 머리 이름은 편성표 이름', await p.$$eval('#stuOut .card .mis-note', ns => ns.some(n => n.textContent.includes('최다온')))
    && (await p.textContent('#stuOut .s-name')) === '최다온');
  check('어긋남 — 원 자료의 이름은 글자로만', await p.evaluate(() => window.__xss === undefined) && (await p.textContent('#stuOut .s-warn')).includes('onerror'));
  await byHak('30205');   // 아래 검사들은 이 학생
  const g3 = await p.$$eval('#stuOut .grp', gs => gs.map(g => g.textContent.replace(/\s+/g, ' ').trim()));
  check('묶음 머리 — 영역 · 건수만, 「문안 합계」 · 한도 표시는 없다(선생님 2026-12-02 「굳이 없어도 될 듯」)', g3.length > 0 && g3.every(t => !t.includes('합계') && !t.includes('바이트')) && !(await p.$('#stuOut .grp .gb')), g3);
  check('직책 같은 덧붙은 정보', t3.includes('직책') && t3.includes('반장'));
  const sessHead = await p.$$eval('#stuOut .sess th', ts => ts.map(t => t.textContent));
  check('회차 표 — 한 칸에 줄바꿈으로 든 회차를 풀어 보인다(회차·시작일자·요일·시간)', sessHead.join() === '회차,시작일자,요일,시간'
    && (await p.$$('#stuOut .sess tbody tr')).length === 2, sessHead);
  // 봉사활동 누가기록 — 나이스 입력창 모양, 회차를 풀어 날짜 순, 시간 누계
  const neis = await p.$$eval('#stuOut .neis tbody tr', trs => trs.map(tr => [...tr.cells].map(td => td.textContent.trim())));
  check('봉사 — 나이스와 같은 칸 차례(시작일자…시간 누계), 입력칸 모양이 아닌 표', (await p.$$eval('#stuOut .neis th', ts => ts.map(t => t.textContent))).join() ===
    '시작일자,종료일자,영역구분,봉사활동내용,학교/개인 구분,장소 또는 주관 기관명,시간,시간 누계' && !(await p.$('#stuOut .neis .f')));
  check('봉사 — 한 칸의 회차 둘을 두 줄로, 날짜 순, 시간 누계 6 → 12', neis.length === 2 && neis[0][0] === '2026.03.09.' && neis[1][0] === '2026.03.16.'
    && neis[0][3] === '교과학습도우미' && neis[0][7] === '6' && neis[1][7] === '12', neis);
  await p.click('#stuOut .neis tbody tr:first-child td.c-content');
  check('봉사 — 칸을 누르면 그 내용이 복사된다', await p.evaluate(() => window.__copied) === '교과학습도우미');
  check('활동별 카드는 처음엔 접혀 있다', !(await p.isVisible('#volSplit')));
  const ln = await p.$eval('#stuOut .card.vol .note .nt', n => [n.clientHeight, n.scrollHeight]);
  check('긴 유의 사항은 줄여 보이고(더보기)', ln[1] > ln[0] + 4 && await p.isVisible('#stuOut .card.vol .note-more'), ln);
  await p.click('#stuOut .card.vol .note-more');
  const ln2 = await p.$eval('#stuOut .card.vol .note .nt', n => [n.clientHeight, n.scrollHeight]);
  check('「더보기」 를 누르면 다 펼쳐지고 「접기」 로 바뀐다', ln2[1] <= ln2[0] + 1 && (await p.textContent('#stuOut .card.vol .note-more')).includes('접기'), ln2);
  await p.click('#volSplitBtn');
  check('「활동별로 나눠 보기」 — 원래 활동 카드(회차 표)가 펼쳐진다', await p.isVisible('#volSplit .sess'));
  check('회차 표에 든 칸은 아래 이름·값 목록에 다시 안 나온다', !(await p.$$eval('#stuOut .ex dt', ds => ds.map(d => d.textContent))).includes('요일'));

  // 이름으로 찾기 — 목록(meta)만 쓰므로 읽기가 늘지 않는다
  await p.fill('#hakbun', '가람');
  await p.waitForFunction(() => document.querySelector('.roster-head').textContent.includes('찾은 학생'));
  const found = await p.$$eval('#stus .stu', bs => bs.map(b => b.querySelector('.num').textContent + ' ' + b.querySelector('.nm').textContent));
  check('이름 찾기 — 반이 달라도 찾고, 반-번호를 같이 보인다', found.join() === '1-1-1 김가람', found);
  await p.click('#stus .stu');
  await p.waitForFunction(() => document.querySelector('#stuOut .s-name')?.textContent === '김가람');
  check('「📋 기재 문안 전체 복사」 단추는 없다(선생님 — 실용성 없음, 2026-10-29) · 위쪽 줄의 「최근 올린 파일」 줄도 없고 「📤 엑셀 올리기」 에 마우스를 올리면 보인다',
    !(await p.$('#copyAll')) && !(await p.$('#fileNote')) && (await p.getAttribute('#upBtn', 'title') || '').startsWith('최근 올린 파일: '));
  await p.fill('#hakbun', '');
  await p.waitForFunction(() => !document.querySelector('.roster-head').textContent.includes('찾은 학생'));

  const inkUnder = () => p.evaluate(() => { const i = document.querySelector('#views > .ink'), on = document.querySelector('#views > button.on');
    return !!i && Math.abs(parseFloat(i.style.left) - on.offsetLeft) < 1 && Math.abs(parseFloat(i.style.width) - on.offsetWidth) < 1; });
  check('밑줄 탭 — 파란 줄이 고른 탭(학생별) 아래', await inkUnder());
  await p.hover('#views button[data-view="act"]');
  check('탭에 회색 음영 없음(마우스를 올려도 바탕은 투명)', await p.$eval('#views button[data-view="act"]', b => getComputedStyle(b).backgroundColor === 'rgba(0, 0, 0, 0)'));
  // 활동별
  await p.click('#views button[data-view="act"]');
  await p.waitForTimeout(80);
  check('탭을 옮기면 파란 줄도 옮겨 간다(활동별)', await inkUnder());
  await p.waitForSelector('#acts .act');
  check('활동별 — 활동 6개', (await p.$$('#acts .act')).length === 6);
  await p.click(`#acts .act[data-id="${robot.id}"]`);
  await p.waitForSelector('#actRows .card');
  check('활동별 — 어긋난 학생 카드에 ⚠ 표시(1-1-2)', await p.$$eval('#actRows .card', cs => cs.filter(c => c.querySelector('.mis')).map(c => c.querySelector('.num').textContent)).then(x => x.join() === '1-1-2'));
  check('로봇 캠프 — 참여 학생 2명, 반별 수', (await p.$$('#actRows .card')).length === 2 && (await p.textContent('#actOut .counts')).includes('1반 2'));
  check('로봇 캠프 — 유의 사항은 상자 없이 굵은 글씨로, 짧으면 다 보인다', await p.isVisible('#actOut .note') && (await p.textContent('#actOut .note')).includes('담임 교사가 최종 수정')
    && +(await p.$eval('#actOut .note', n => getComputedStyle(n).fontWeight)) >= 700 && await p.$eval('#actOut .note', n => getComputedStyle(n).borderLeftWidth === '0px' && getComputedStyle(n).backgroundColor === 'rgba(0, 0, 0, 0)')
    && !(await p.$('#actOut .note .note-more')));
  check('로봇 캠프 — 시트·파일 이름', (await p.textContent('#actOut')).includes('파일: sgb-4.xlsx'));
  const rowTxt = await p.textContent('#actRows');
  check('태그 섞인 문안도 글자 그대로', rowTxt.includes('<b>태그</b>') && await p.evaluate(() => !document.querySelector('#actRows b')));
  // 봉사 — 활동별에서도 학생별처럼 나이스 칸 차례 표, 맨 앞에 학번·이름(선생님 요청 2026-10-28)
  await p.click(`#acts .act[data-id="${vol.id}"]`);
  await p.waitForSelector('#actRows table.neis');
  const vHeads = await p.$$eval('#actRows table.neis thead th', ths => ths.map(t => t.textContent.trim()));
  check('봉사 활동별 — 카드 대신 나이스 칸 차례 표, 맨 앞에 학번·이름', vHeads.slice(0, 4).join() === '학번,이름,시작일자,종료일자'
    && vHeads.at(-1) === '시간' && !(await p.$('#actRows .card, #actRows .c-total')), vHeads);   // 누계는 뺐다(선생님 요청 2026-10-28 — 학생별 누가기록 표에만)
  const vRow = async () => p.$$eval('#actRows table.neis tbody tr', trs => trs.map(tr => [...tr.cells].map(td => td.textContent.trim())));
  const v1 = await vRow();
  check('— 1학년: 10101 김가람 · 2026.04.10. · 헌혈 · 4시간(누계 칸 없음)', v1.length === 1 && v1[0][0] === '10101' && v1[0][1] === '김가람'
    && v1[0][2] === '2026.04.10.' && v1[0].includes('헌혈') && v1[0].at(-1) === '4' && v1[0].length === 9, v1);
  await p.click('#selAG button[data-g="3"]');
  await p.waitForFunction(() => document.querySelectorAll('#actRows table.neis tbody tr').length === 2);
  const v3 = await vRow();
  check('— 한 칸에 든 회차는 한 줄씩, 학번·이름은 그 학생 첫 줄에만(두 줄에 걸침), 시간은 회차마다(6 · 6)',
    v3[0][0] === '30205' && v3[0][1].includes('박나래') && v3[1][0] === '2026.03.16.' && v3[0].at(-1) === '6' && v3[1].at(-1) === '6'
    && (await p.$eval('#actRows td.c-nm', td => td.rowSpan)) === 2, v3);
  check('— PC: 학번·이름이 한 줄(꺾이지 않음)', await p.evaluate(() => ['.c-hak', '.c-nm'].every(sel => {
    const td = document.querySelector('#actRows ' + sel), lh = parseFloat(getComputedStyle(td).lineHeight) || 24;
    const r = document.createRange(); r.selectNodeContents(td); return r.getClientRects().length === 1 || r.getBoundingClientRect().height < lh * 1.5; })));
  if (process.env.SGB_SHOTS){ await p.setViewportSize({ width: 1440, height: 900 }); await shot(p, '#actOut', '6-vol-act-pc'); await p.setViewportSize({ width: 1100, height: 900 }); }
  await p.click('#actRows td.c-nm');
  check('— 칸을 누르면 복사(이름)', (await p.evaluate(() => window.__copied)) === '박나래');
  // 「전체」 — 업무 담당자가 모든 학년을 한 번에(선생님 요청 2026-10-28)
  check('학년 탭 맨 앞에 「전체」', (await p.$$eval('#selAG button', bs => bs.map(b => b.textContent.trim()))).join() === '전체,1학년,2학년,3학년');
  await p.click('#selAG button[data-g="all"]');
  await p.waitForFunction(() => document.querySelectorAll('#actRows table.neis tbody tr').length === 4);
  const vAll = await vRow();
  check('「전체」 — 모든 학년을 학년·반·번호 순으로(10101 → 20101 → 30205), 칩은 「전체 학년 3」 하나',
    vAll[0][0] === '10101' && vAll[1][0] === '20101' && vAll[2][0] === '30205' && (await p.textContent('#actChips')).replace(/\s+/g, ' ').trim() === '전체 학년 3'
    && (await p.$$('#actChips .chip')).length === 1, [vAll.map(r => r[0]), await p.textContent('#actChips')]);
  check('— 고른 탭을 기억한다(다시 열어도 전체)', await p.evaluate(() => JSON.parse(localStorage.getItem('ynhs-sgb') || '{}').ag) === 'all');
  await p.click(`#acts .act[data-id="${robot.id}"]`);
  await p.waitForSelector('#actRows .card');
  check('— 봉사가 아닌 활동은 그대로 카드', !(await p.$('#actRows table.neis')));
  await p.fill('#actQ', '없는활동');
  await p.waitForFunction(() => document.querySelector('#acts').textContent.includes('맞는 활동이 없습니다'));
  check('활동 찾기 — 없으면 안내', true);
  await p.fill('#actQ', '');

  // 창체 일정
  await p.click('#views button[data-view="sch"]');
  await p.waitForSelector('table tbody tr');
  check('창체 일정 — 활동 내용이 있는 줄만(소계·내용 없는 줄은 없는 줄로) 3줄', (await p.$$('table tbody tr')).length === 3
    && (await p.textContent('table')).includes('도서관 활용교육') && !(await p.textContent('table')).includes('소계'));
  check('창체 일정 — 거르기 칩: 전체 · 자율·자치 1 · 진로 1 · 동아리 1', (await p.$$eval('#schKinds .chip', cs => cs.map(c => c.textContent.replace(/\s+/g, '')))).join() === '전체,자율·자치1,진로1,동아리1');
  await p.click('#schKinds .chip[data-k="jin"]');
  await p.waitForFunction(() => document.querySelectorAll('table tbody tr').length === 1);
  check('진로만 — 활동 영역이 비어도 진로 시간 칸으로 가른다, 건수·이수시간', (await p.textContent('table tbody')).includes('진로 롤모델 조사')
    && (await p.textContent('.sch-sum')).includes('1건') && (await p.textContent('.sch-sum')).includes('이수 1시간'));
  await p.click('#schKinds .chip[data-k="club"]');
  await p.waitForFunction(() => document.querySelector('table tbody').textContent.includes('동아리 편성'));
  check('동아리만', (await p.$$('table tbody tr')).length === 1);
  check('활동 내용·활동 영역 칸은 짧아도 왼쪽 정렬, 숫자 칸은 가운데', await p.$eval('table tbody tr td:nth-child(11)', td => getComputedStyle(td).textAlign) === 'left'
    && await p.$eval('table tbody tr td:nth-child(10)', td => getComputedStyle(td).textAlign) === 'left'
    && await p.$eval('table tbody tr td:nth-child(4)', td => getComputedStyle(td).textAlign) === 'center');
  await p.click('#schKinds .chip[data-k=""]');
  check('오류 없음', p.errors.length === 0, p.errors);
  await keep(p);
  await p.context().close();
}

// 3-2 다시 올리기(로봇 문안이 바뀌고 학급 임원 시트가 빠진 파일) — 관리자도 기본은 「추가·수정」: 빠진 것은 그대로
{
  const p = await openAs(ADMIN);
  await p.waitForSelector('#upBtn');
  await p.evaluate(() => { window.__OPS__ = { get: 0, set: 0, del: 0, w: [] }; });
  await p.setInputFiles('#upFile', FILE2);
  await p.waitForSelector('#upGo');
  const panel = await p.textContent('#upPanel');
  check('미리보기 — 바뀐 시트와 건수(2건 → 2건)', panel.includes('내용이 바뀜 1') && (await p.textContent('#upChanged')).includes('2건 → 2건'), panel.slice(0, 400));
  check('미리보기 — 그대로 5', panel.includes('그대로 5'));
  const miss = await p.textContent('#upMissing');
  check('미리보기 — 이 파일에 없는 기존 시트는 「그대로 둡니다」(기본 추가·수정, 묻지 않음)',
    miss.includes('기존 자료 1개') && miss.includes('그대로 둡니다') && !(await p.isVisible('#upMissing select')), miss);
  check('관리자에게만 「올리는 방식」 — 추가·수정이 기본', await p.isVisible('#upMode')
    && await p.$eval('input[name="upMode"]:checked', r => r.value) === 'add');
  check('「내용이 바뀜」 에 기존 것을 누가 언제 올렸는지(관리자)', (await p.textContent('#upChanged')).includes('기존: 관리자'),
    await p.textContent('#upChanged'));
  await p.click('#upGo');
  await p.waitForFunction(() => document.getElementById('upPanel').textContent.includes('올렸습니다'));
  const ops = await p.evaluate(() => window.__OPS__);
  const keys = await p.evaluate(() => Object.keys(window.__FS__));
  const msg = await p.textContent('#upPanel');
  // 바뀐 활동은 새 이름(내용 지문 ver)으로 쓰고 옛 판은 목록을 바꿔 단 뒤 지운다 — 끊긴 업로드가 남길 기존 문서를 덮지 못하게(2026-10-31)
  const wr = (ops.w || []).filter(([k, r]) => k === 's' && !/^saenggibu\/(lock|log|dirty)$/.test(r)).map(x => x[1]);
  const dl = (ops.w || []).filter(([k, r]) => k === 'd' && !/^saenggibu\/(lock|log|dirty)$/.test(r)).map(x => x[1]);
  check('남기면 — 바뀐 문서만 쓴다(로봇 활동 새 판 조각·양식 · 학생 1-1-1 · 목록 둘) · 옛 판 조각·양식 둘은 지운다', dataOps(ops).set === 5 && dataOps(ops).del === 2
    && wr.includes('saenggibuStu/1-1-1') && wr.some(r => r.startsWith(`saenggibuAct/${robot.id}.`)) && wr.some(r => r.startsWith(`saenggibu/fmt-${robot.id}.`))
    && dl.length === 2 && dl.every(r => r.startsWith(`saenggibuAct/${robot.id}`) || r.startsWith(`saenggibu/fmt-${robot.id}`)) && !wr.some(r => r.includes(officer.id)), { wr, dl });
  check('쓰는 동안 잠그고, 다 쓰면 푼다', ops.w[0]?.[1] === 'saenggibu/lock' && ops.w.at(-1)?.[0] === 'd' && ops.w.at(-1)?.[1] === 'saenggibu/lock'
    && !keys.includes('saenggibu/lock'), ops.w.map(x => x.join(':')));
  const lg = await p.evaluate(() => window.__FS__['saenggibu/log']);
  check('올린 기록 — 누가 · 어느 파일 · 바뀐 활동', lg?.items?.[0]?.by === ADMIN_E && lg.items[0].file === 'sgb-5.xlsx'
    && lg.items[0].changed.length === 1, lg?.items?.[0]);
  check('남긴 시트의 활동 문서·양식 문서가 그대로 있다', keys.some(k => k.startsWith(`saenggibuAct/${officer.id}`)) && keys.some(k => k.startsWith(`saenggibu/fmt-${officer.id}`)));
  check('결과 안내 — 추가·바뀜·남김·지움', msg.includes('추가 0 · 바뀜 1 · 남김 1 · 지움 0'), msg);
  const s325 = await p.evaluate(() => window.__FS__['saenggibuStu/3-2-5']);
  check('남긴 시트의 문안이 학생 문서에 그대로(3-2-5 세 건)', s325.items.length === 3, s325);
  const meta = await p.evaluate(() => window.__FS__['saenggibu/meta']);
  check('남긴 활동은 처음 파일 이름, 바뀐 활동은 새 파일 이름', meta.activities.find(a => a.id === officer.id).file === 'sgb-4.xlsx'
    && meta.activities.find(a => a.id === robot.id).file === 'sgb-5.xlsx');
  check('바뀐 문안이 화면에 — 로봇', (await p.evaluate(() => window.__FS__['saenggibuStu/1-1-1'].items.map(i => i.b || '').join('|'))).includes('발표함'));
  const rb = meta.activities.find(a => a.id === robot.id);
  check('바뀐 활동에 올린 사람·바뀐 날짜(처음 날짜는 첫 올리기 것)', rb.by === ADMIN_E && rb.upd && rb.since && rb.since < rb.upd, rb);
  await keep(p);
  await p.context().close();
}

// 3-2a 남길 자료 일부를 못 읽으면 — 조용히 비우지 않고 멈춘다(아무것도 안 쓴다)
{
  const saved = STORE;
  STORE = Object.fromEntries(Object.entries(saved).filter(([k]) => !k.startsWith(`saenggibuAct/${officer.id}`)));
  const p = await openAs(ADMIN);
  await p.waitForSelector('#upBtn');
  await p.evaluate(() => { window.__OPS__ = { get: 0, set: 0, del: 0, w: [] }; });
  await p.setInputFiles('#upFile', FILE2);
  await p.waitForSelector('#upGo');
  await p.click('#upGo');
  await p.waitForFunction(() => /실패|올렸습니다/.test(document.getElementById('upPanel').textContent));
  const ops = await p.evaluate(() => window.__OPS__);
  check('남길 자료를 못 읽으면 실패로 멈추고 아무것도 안 쓴다(잠금도 푼다)', dataOps(ops).set === 0 && dataOps(ops).del === 0
    && !(await p.evaluate(() => 'saenggibu/lock' in window.__FS__))
    && (await p.textContent('#upPanel')).includes('못 읽었습니다'), ops);
  check('실패하면 다시 누를 수 있다', !!(await p.$('#upGo')) && await p.isEnabled('#upGo'));
  await p.context().close();
  STORE = saved;
}

// 3-2b 같은 파일을 한 번 더 — 이번엔 관리자가 「전체 바꾸기」(합본): 빠진 시트는 기본 지우기, 확인 창
{
  const p = await openAs(ADMIN);
  await p.waitForSelector('#upBtn');
  await p.evaluate(() => { window.__OPS__ = { get: 0, set: 0, del: 0, w: [] }; });
  await p.setInputFiles('#upFile', FILE2);
  await p.waitForSelector('#upMode');
  check('같은 파일이면 바뀐 것 없음 — 남겨 둔 시트만 「그대로 둡니다」', !(await p.$('#upChanged')) && (await p.textContent('#upPanel')).includes('그대로 6'));
  await p.check('input[name="upMode"][value="replace"]');
  check('「전체 바꾸기」 를 고르면 빠진 시트 목록이 열리고 기본은 「지우기」', await p.isVisible('#upMissing select')
    && await p.$$eval('#upMissing select', ss => ss.every(s => s.value === 'del')) && (await p.textContent('#upMissHow')).includes('지웁니다'));
  await shot(p, '#upPanel', '3-preview-replace');
  let asked = '';
  p.once('dialog', d => { asked = d.message(); d.accept(); });
  await p.click('#upGo');
  await p.waitForFunction(() => document.getElementById('upPanel').textContent.includes('올렸습니다'));
  const ops = await p.evaluate(() => window.__OPS__);
  const keys = await p.evaluate(() => Object.keys(window.__FS__));
  check('지우기 전에 확인 창 — 몇 개 · 무엇', asked.includes('1개를 지웁니다') && asked.includes('학생회 임원'), asked);
  check('지우면 — 그 활동 문서·양식 문서를 지우고 3-2-5 · 목록 둘만 쓴다', dataOps(ops).del === 2 && dataOps(ops).set === 3
    && !keys.some(k => k.startsWith(`saenggibuAct/${officer.id}`)) && !keys.some(k => k.startsWith(`saenggibu/fmt-${officer.id}`)), ops);
  check('결과 안내 — 지움 1', (await p.textContent('#upPanel')).includes('남김 0 · 지움 1'));
  const s325 = await p.evaluate(() => window.__FS__['saenggibuStu/3-2-5']);
  check('3-2-5 학생 문서에서도 그 활동이 빠졌다', s325.items.length === 2, s325);
  check('오류 없음(다시 올리기)', p.errors.length === 0, p.errors);
  await keep(p);
  await p.context().close();
}

// 3-3 다른 선생님 — 보고, 올리고, 엑셀로도 받는다(선생님 2026-12-17 「엑셀로 받기는 전 교직원한테 공개」 — 그 전에는 받기가 관리자만).
// 관리 · 고치기 모드는 그대로 관리자만
{
  const p = await openAs(KIM, { width: 390 });
  await p.waitForSelector('#stus .stu');
  const canDl = await p.isVisible('#dlBtn');
  check('다른 교사 — 자료가 보이고 올리기 단추도 있다(부서가 바로 올린다), 엑셀로 받기도 있다(2026-12-17 전 교직원 공개)',
    await p.isVisible('#upBtn') && canDl);
  check('— 관리 · 고치기 모드는 여전히 관리자만', !(await p.isVisible('#admBtn')) && !(await p.isVisible('#fixModeBtn')));
  // 받은 파일이 관리자가 받은 것과 같다(같은 시트 · 같은 줄 수) — 읽기 권한은 원래 교사 전체다(firestore.rules 의 saenggibu*)
  if (canDl){
    const grabXl = async page => { const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#dlBtn')]);
      const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(await dl.path());
      return { name: await page.evaluate(() => window.__dlName), sheets: wb.worksheets.map(w => [w.name, w.actualRowCount]) }; };
    const mine = await grabXl(p);
    const ad = await openAs(ADMIN);
    await ad.waitForSelector('#dlBtn');
    const theirs = await grabXl(ad);
    await ad.context().close();
    check('— 다른 교사가 받은 파일: 이름 · 목차가 맨 앞 · 관리자가 받은 것과 같은 시트와 줄 수', /^학교생활기록부 기재 보조자료_\d{4}-\d{2}-\d{2}\.xlsx$/.test(mine.name)
      && mine.sheets[0]?.[0] === '목차' && mine.sheets.length > 1 && mine.sheets.some(([, n]) => n > 5)
      && JSON.stringify(mine.sheets) === JSON.stringify(theirs.sheets), { mine, theirs });
    check('— 받는 동안 오류 없음', p.errors.length === 0, p.errors);
  } else check('— 다른 교사가 받은 파일: 이름 · 목차가 맨 앞 · 관리자가 받은 것과 같은 시트와 줄 수', false, '「엑셀로 받기」 단추가 없다');
  check('폰 폭에서 가로로 넘치지 않는다', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  // 폰 — 학년 탭 → 반 격자 → 학생 큰 단추 → 상세만, ◀ ▶ 로 넘기고 ← 로 돌아오기
  check('폰: 명단은 한 줄에 한 명(번호 차례대로 위에서 아래로)', await p.evaluate(() => { const b = [...document.querySelectorAll('#stus .stu')];
    return b.length > 1 && b.every((x, i) => i === 0 || x.getBoundingClientRect().top > b[i - 1].getBoundingClientRect().top); }));
  check('폰: 반은 학년 탭 + 격자(PC 목록은 숨김)', await p.isVisible('.cls-m .g-tab') && !(await p.isVisible('.cls-pc')) && !(await p.isVisible('#stuOut')));
  await p.click('.cls-m .g-tab[data-g="3"]');
  await p.waitForFunction(() => document.querySelector('.roster-head').textContent.includes('3학년 2반'));
  check('폰: 학년 탭을 누르면 그 학년 첫 반 명단', (await p.$$eval('.cls-grid .cl-item', bs => bs.map(b => { const c = b.cloneNode(true); c.querySelectorAll('.fresh').forEach(x => x.remove()); return c.textContent.trim(); }))).join() === '2반');
  await p.click('.cls-m .g-tab[data-g="1"]');
  await p.waitForFunction(() => document.querySelector('.roster-head').textContent.includes('1학년 1반'));
  await p.click('#stus .stu[data-n="1"]');
  await p.waitForSelector('#stuOut .s-name');
  check('폰: 학생을 고르면 상세만 화면 가득(반·명단 숨김)', await p.isVisible('#stuOut') && !(await p.isVisible('#stus')) && !(await p.isVisible('.cls-m')));
  check('폰: 위쪽 줄 — ← 1학년 1반 · 다음 학생(2번)', (await p.textContent('#mBack')).includes('1학년 1반') && (await p.$$('#mNav .m-step')).length === 1
    && (await p.textContent('#mNav .m-step')).includes('2'));
  await p.click('#mNav .m-step');
  await p.waitForFunction(() => document.querySelector('#stuOut .s-id')?.textContent.includes('2번'));
  // 2번 다음에 편성표에만 있는 3번(정하늘)이 있다 — 이전·다음 둘 다
  const steps = await p.$$eval('#mNav .m-step', bs => bs.map(b => b.textContent.trim()));
  check('폰: 다음 학생으로 넘어가고, 이전(◀ 1)·다음(3 ▶)', steps.length === 2 && steps[0].startsWith('◀ 1') && steps[1].startsWith('3') && steps[1].endsWith('▶'), steps);
  await p.click('#mBack');
  check('폰: ← 를 누르면 명단으로, 고른 학생에 표시', await p.isVisible('#stus') && !(await p.isVisible('#stuOut'))
    && (await p.$eval('#stus .stu.on', b => b.dataset.n)) === '2');
  check('폰: 단계마다 가로로 넘치지 않는다', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  // 폰 — 활동별에서 활동을 누르면 상세가 보여야 한다. 학생별 단계식 규칙(.pane3:not(.has-detail) .p-detail 숨김)이
  // 활동별 칸에도 걸려 폰에서는 활동 상세가 아예 안 보였다(2026-10-28 봉사 표를 보다 찾음)
  await p.click('#views button[data-view="act"]');
  await p.waitForSelector('#acts .act');
  await p.click(`#acts .act[data-id="${vol.id}"]`);
  await p.waitForSelector('#actRows table.neis', { state: 'attached' });
  check('폰: 활동별에서 활동을 누르면 상세가 보인다', await p.isVisible('#actOut') && await p.isVisible('#actRows table.neis'));
  await p.click('#selAG button[data-g="3"]').catch(() => {});
  await p.waitForTimeout(200);
  check('폰: 봉사 표 — 학번·이름이 덩어리 머리에, 가로로 넘치지 않는다', (await txt(p, '#actRows tr.who-first')).includes('30205')
    && await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  check('폰: 날짜·시간이 화면 안에(학번·이름 아래 줄)', await p.evaluate(() => {
    const tr = document.querySelector('#actRows tr.who-first'), box = document.getElementById('actRows').getBoundingClientRect();
    const nm = tr.querySelector('.c-nm').getBoundingClientRect();
    return ['.c-start', '.c-hours'].every(sel => { const r = tr.querySelector(sel).getBoundingClientRect();
      return r.width > 0 && r.right <= box.right + 1 && r.top >= nm.bottom - 1; }); }));
  await shot(p, '#actRows', '7-vol-act-phone');
  await p.click('#views button[data-view="stu"]');
  await p.waitForSelector('.cls-m .g-tab');
  check('오류 없음(다른 교사)', p.errors.length === 0, p.errors);
  await p.context().close();
}
// 3-3a 부서가 바로 올리기 — 김 선생님이 시트 하나를 올린다(나머지는 그대로), 교사에겐 「전체 바꾸기」 가 없다
const STORE_B = JSON.parse(JSON.stringify(STORE));          // 뒤 검사를 위해 이 묶음이 끝나면 되돌린다
const upload = async (p, file) => { await p.setInputFiles('#upFile', file); await p.waitForSelector('#upGo'); };
const done = p => p.waitForFunction(() => /올렸습니다|실패/.test(document.getElementById('upPanel').textContent));
// 관리 화면 — 결과(admMsg)가 뜨거나 실패(admEdMsg·admMsg)가 뜰 때까지
const adminDone = (p, word) => p.waitForFunction(w => { const a = document.getElementById('admMsg')?.textContent || '', e = document.getElementById('admEdMsg')?.textContent || '';
  return a.includes(w) || /실패/.test(a + e); }, word, { timeout: 15000 }).catch(() => {});
{
  const p = await openAs(KIM);
  await p.waitForSelector('#upBtn');
  await upload(p, FILE_K1);
  check('교사 미리보기 — 「올리는 방식」 이 없다(전체 바꾸기는 관리자만), 빠진 시트는 그대로',
    !(await p.$('#upMode')) && (await p.textContent('#upMissing')).includes('그대로 둡니다') && !(await p.$('#upMissing select')));
  const n0 = STORE['saenggibu/meta'].activities.length;
  await p.click('#upGo'); await done(p);
  const meta = await p.evaluate(() => window.__FS__['saenggibu/meta']);
  const rd = meta.activities.find(a => a.sheet === '<자>교무(독서 토론)');
  check(`김 선생님 시트가 더해지고 나머지는 그대로(${n0} → ${n0 + 1})`, rd && meta.activities.length === n0 + 1
    && (await p.textContent('#upPanel')).includes('추가 1'), meta.activities.map(a => a.sheet));
  check('올린 사람·날짜 — 새로 들어온 활동(처음 날짜 = 바뀐 날짜)', rd?.by === KIM && rd.since && rd.since === rd.upd, rd);
  await keep(p);
  await p.context().close();
}
// 3-3b 다른 선생님이 남의 활동을 고쳐 올리면 — 묻고, 기본은 건너뛰기
{
  const p = await openAs(LEE);
  await p.waitForSelector('#upBtn');
  await upload(p, FILE_K2);
  await shot(p, '#upPanel', '1-preview-foreign');
  const chg = await p.textContent('#upChanged');
  check('남이 올린 활동 — ⚠ 누가 올렸는지, 기본은 「건너뛰기」', chg.includes('kim 선생님이 올린 활동') && await p.$eval('#upChanged select', s => s.value) === 'skip', chg);
  await p.click('#upGo'); await done(p);
  let s111 = await p.evaluate(() => window.__FS__['saenggibuStu/1-1-1']);
  check('건너뛰면 김 선생님 문안 그대로, 결과에 「건너뜀 1」', s111.items.some(i => i.b === '독서 토론에 참여함.') && !s111.items.some(i => i.b === '다른 선생님이 고친 문안.')
    && (await p.textContent('#upPanel')).includes('건너뜀 1'), await p.textContent('#upPanel'));
  await keep(p);
  await upload(p, FILE_K2);
  await p.selectOption('#upChanged select', 'put');
  await p.click('#upGo'); await done(p);
  s111 = await p.evaluate(() => window.__FS__['saenggibuStu/1-1-1']);
  const rd = (await p.evaluate(() => window.__FS__['saenggibu/meta'])).activities.find(a => a.sheet === '<자>교무(독서 토론)');
  check('「바꾸기」 를 고르면 바뀌고, 올린 사람이 이 선생님으로(처음 날짜는 그대로)', s111.items.some(i => i.b === '다른 선생님이 고친 문안.')
    && rd.by === LEE && rd.since < rd.upd
    && !((await p.evaluate(() => window.__FS__['saenggibuStu/1-1-2']))?.items || []).some(i => i.b === '토론 사회를 봄.'), rd);
  await keep(p);
  await p.context().close();
}
// 3-3c 이름을 바꿔 낸 새 판 — ⊙ 활동명이 같으면 묻는다(겹치는 줄이 없으면 따로 추가를 미리), 「이걸로 교체」 하면 옛것이 빠지고 자리를 잇는다
{
  const p = await openAs(LEE);
  await p.waitForSelector('#upBtn');
  await upload(p, FILE_K3);
  await shot(p, '#upPanel', '2-preview-lookalike');
  const add = await p.textContent('#upAdded');
  check('활동명이 같은 기존 활동 — 「…와 활동명이 같습니다」, 겹치는 줄이 없으면(같은 줄 0건) 「따로 추가」 를 미리 골라 둔다', add.includes('활동명이 같습니다') && add.includes('교무(독서 토론)')
    && /같은 줄\s*0건/.test(add) && await p.isChecked('#upAdded input[type=radio][value="new"]'), add);
  const before = (await p.evaluate(() => window.__FS__['saenggibu/meta'])).order;
  const nBefore = (await p.evaluate(() => window.__FS__['saenggibu/meta'])).activities.length;
  const oldId = (await p.evaluate(() => window.__FS__['saenggibu/meta'])).activities.find(a => a.sheet === '<자>교무(독서 토론)').id;
  await p.check('#upAdded input[type=radio][value="swap"]');
  await p.click('#upGo'); await done(p);
  const meta = await p.evaluate(() => window.__FS__['saenggibu/meta']);
  const nw = meta.activities.find(a => a.sheet === '<자>교무(독서토론 활동)');
  check('바꾸면 — 옛 시트는 빠지고 새 시트가 옛 자리에(활동 수 그대로)', nw && !meta.activities.some(a => a.id === oldId) && meta.activities.length === nBefore
    && meta.order.indexOf(nw.id) === before.indexOf(oldId), [meta.order, before]);
  check('— 처음 날짜는 옛것에서(「수정」 으로 보이게)', nw.since && nw.since < nw.upd, nw);
  await keep(p);
  await p.context().close();
}
// 3-3c1 활동명이 같은 기존 활동 — 줄 단위로 맞댄 건수와 세 선택지(합치기 · 이걸로 교체 · 따로 추가)
// 선생님 2026-12-21: 「2학기 봉사활동 실적_1221(수정).xlsx」 를 올리니 「기존 「봉사활동 실적」 의 새 판인가요? [따로 추가]」 만 떠서 무엇을 고르면
// 어떻게 되는지 알 수 없었다(「따로 추가가 정확히 뭔지 분간이 안 돼 · 새 판이라고 해도 합쳐지지 기존 게 지워지니 · 중복된 거 제외하고 합치기 · 내가 정할 수 있게 정보를」)
console.log('\n[활동명이 같은 기존 활동 — 건수와 세 선택지]');
{
  const saved = STORE;
  STORE = { 'students/main': { students: ROSTER } };
  { const p = await openAs(KIM); await p.waitForSelector('#upBtn'); await upload(p, FILE_V1); await p.click('#upGo'); await done(p); await keep(p); await p.context().close(); }
  const base = STORE;
  const oldAct = base['saenggibu/meta'].activities.find(a => a.sheet === '<누>창의(봉사실적)');
  check('(준비) 기존 「봉사활동 실적」 3건', oldAct?.count === 3, base['saenggibu/meta'].activities.map(a => [a.sheet, a.count]));
  const rowsOf = (fsx, key) => fsx[`saenggibuStu/${key}`]?.items || [];
  const hoursOf = (fsx, key) => rowsOf(fsx, key).map(it => String((it.x || [])[2])).join();
  const open2 = async file => { STORE = JSON.parse(JSON.stringify(base)); const p = await openAs(LEE); await p.waitForSelector('#upBtn'); await upload(p, file); return p; };
  {
    const p = await open2(FILE_V2);
    const box = (await p.textContent('#upAdded')).replace(/\s+/g, ' ');
    check('미리보기 — 활동명이 같은 기존 활동을 알려 주고, 줄 단위로 맞댄 건수: 같은 줄 2 · 이 파일에만 2 · 기존에만 1',
      box.includes('활동명이 같습니다') && box.includes('봉사활동 실적') && box.includes('<누>창의(봉사실적)')
      && /같은 줄 2건/.test(box) && /이 파일에만 있는 줄 2건/.test(box) && /기존에만 있는 줄 1건/.test(box), box);
    const opts = await p.$$eval('#upAdded input[type=radio]', rs => rs.map(r => [r.value, r.checked, r.disabled, r.closest('label').textContent.replace(/\s+/g, ' ').trim()]));
    check('— 선택지 셋마다 고르면 어떻게 되는지 건수로: 합치면 모두 5건 · 교체하면 4건이 되고 1건이 사라짐 · 따로 추가하면 같은 줄 2건이 두 번',
      opts.map(o => o[0]).join() === 'merge,swap,new' && /합치기/.test(opts[0][3]) && /모두 5건/.test(opts[0][3]) && /이걸로 교체/.test(opts[1][3]) && /4건/.test(opts[1][3])
      && /1건이 사라집니다/.test(opts[1][3]) && /따로 추가/.test(opts[2][3]) && /2건이 두 번/.test(opts[2][3]), opts);
    check('— 기존에만 있는 줄이 있으면 미리 골라 두지 않는다(올리는 사람이 정한다)', opts.every(o => !o[1] && !o[2]), opts);
    check('— 고쳐 쓴 줄로 보이는 것을 알려 준다(기존에만 있는 1건은 같은 학생의 줄이 이 파일에 따로 있다)', /고쳐 쓴 줄/.test(box), box);
    check('— 봉사는 따로 추가하면 시간도 두 번 더해진다고 알려 준다', /시간도 두 번/.test(opts[2][3]), opts[2][3]);
    await p.click('#upGo');
    await p.waitForTimeout(300);
    check('— 고르지 않고 「올리기」 를 누르면 골라 달라고 하고 올리지 않는다', (await txt(p, '#upMsg')).includes('골라 주세요')
      && (await p.evaluate(() => window.__FS__['saenggibu/meta'].activities.length)) === 1 && !(await p.isDisabled('#upGo')), await txt(p, '#upMsg'));
    const lists = await p.$$eval('#upAdded details', ds => ds.map(d => d.textContent.replace(/\s+/g, ' ').trim()));
    check('— 기존에만 있는 줄 · 이 파일에만 있는 줄을 펼쳐 볼 수 있다(학번 · 이름 · 내용)', lists.length === 2
      && lists.some(t => t.includes('기존에만') && t.includes('1-1-1') && t.includes('김가람') && t.includes('급식 도우미'))
      && lists.some(t => t.includes('이 파일에만') && t.includes('도서관 정리')), lists);
    check('— 「이 파일에 없는 기존 자료 … 그대로 둡니다」 에는 위에서 고르는 그 활동을 세지 않는다(헷갈리지 않게)', !(await p.$('#upMissing')), await txt(p, '#upMissing'));
    await shot(p, '#upPanel', '2-preview-same-title');
    if (process.env.LOOK_SHOT) await p.locator('#upPanel').screenshot({ path: process.env.LOOK_SHOT });
    await p.check('#upAdded input[type=radio][value="merge"]');
    await p.click('#upGo'); await done(p);
    const fs1 = await p.evaluate(() => window.__FS__), m1 = fs1['saenggibu/meta'];
    const a1 = m1.activities.find(a => a.id === oldAct.id);
    check('합치기 — 활동은 하나 그대로(기존 시트 이름 · id), 줄은 기존 3 + 이 파일에만 2 = 5건', m1.activities.length === 1 && a1?.sheet === '<누>창의(봉사실적)' && a1.count === 5,
      m1.activities.map(a => [a.sheet, a.count]));
    check('— 학생 줄: 김가람 3줄(2 · 3 · 4시간 — 옛 줄과 고친 줄이 둘 다 남는다) · 최다온 2줄(같은 줄은 한 번만 + 새 줄)',
      hoursOf(fs1, '1-1-1') === '2,3,4' && hoursOf(fs1, '1-1-2') === '2,1', [hoursOf(fs1, '1-1-1'), hoursOf(fs1, '1-1-2')]);
    check('— 처음 올린 때는 그대로 · 바뀐 때만 지금, 더한 줄에만 바뀐 때(u)', !!a1 && a1.since === oldAct.since && a1.upd > oldAct.upd
      && rowsOf(fs1, '1-1-1').map(it => !!it.u).join() === 'false,false,true' && rowsOf(fs1, '1-1-2').map(it => !!it.u).join() === 'false,true', rowsOf(fs1, '1-1-1'));
    check('— 기존 양식(내려받을 때 쓰는 틀)이 남아 있다', Object.keys(fs1).some(k => k.startsWith('saenggibu/fmt-' + oldAct.id)), Object.keys(fs1).filter(k => k.includes('fmt')));
    check('— 결과에 합친 건수를 알려 준다', (await txt(p, '#upPanel')).includes('합치기') && (await txt(p, '#upPanel')).includes('2건'), await txt(p, '#upPanel'));
    check('오류 없음(합치기)', p.errors.length === 0, p.errors);
    await p.context().close();
  }
  {
    const p = await open2(FILE_V2);
    await p.check('#upAdded input[type=radio][value="swap"]');
    await p.click('#upGo'); await done(p);
    const fs2 = await p.evaluate(() => window.__FS__), m2 = fs2['saenggibu/meta'];
    check('이걸로 교체 — 활동은 하나(이 파일의 시트로), 4건: 기존에만 있던 줄(3시간)은 사라진다', m2.activities.length === 1 && m2.activities[0].sheet === '2학기 봉사활동 내역 (2)'
      && m2.activities[0].count === 4 && hoursOf(fs2, '1-1-1') === '2,4' && hoursOf(fs2, '1-1-2') === '2,1', [m2.activities.map(a => [a.sheet, a.count]), hoursOf(fs2, '1-1-1'), hoursOf(fs2, '1-1-2')]);
    await p.context().close();
  }
  {
    const p = await open2(FILE_V2);
    await p.check('#upAdded input[type=radio][value="new"]');
    await p.click('#upGo'); await done(p);
    const fs3 = await p.evaluate(() => window.__FS__), m3 = fs3['saenggibu/meta'];
    check('따로 추가 — 활동이 둘(기존 3건 그대로 + 이 파일 4건), 같은 줄이 두 번 보인다(김가람의 2시간 줄이 둘)', m3.activities.length === 2
      && m3.activities.map(a => a.count).sort().join() === '3,4' && hoursOf(fs3, '1-1-1').split(',').filter(h => h === '2').length === 2,
      [m3.activities.map(a => [a.sheet, a.count]), hoursOf(fs3, '1-1-1')]);
    await p.context().close();
  }
  {
    const p = await open2(FILE_V3);
    const box = (await p.textContent('#upAdded')).replace(/\s+/g, ' ');
    check('기존 줄이 이 파일에 다 있으면(같은 줄 3 · 이 파일에만 1 · 기존에만 0) — 「합치기」 를 미리 골라 둔다',
      /같은 줄 3건/.test(box) && /이 파일에만 있는 줄 1건/.test(box) && /기존에만 있는 줄 0건/.test(box) && await p.isChecked('#upAdded input[type=radio][value="merge"]'), box);
    await p.click('#upGo'); await done(p);
    const fs4 = await p.evaluate(() => window.__FS__);
    check('— 그대로 올리면 기존 활동에 1건만 더해진다(4건 · 같은 줄은 두 번 생기지 않는다)', fs4['saenggibu/meta'].activities.length === 1 && fs4['saenggibu/meta'].activities[0].count === 4
      && fs4['saenggibu/meta'].activities[0].id === oldAct.id && hoursOf(fs4, '1-1-1') === '2,3' && hoursOf(fs4, '1-1-2') === '2,1', fs4['saenggibu/meta'].activities.map(a => [a.sheet, a.count]));
    await p.context().close();
  }
  {
    // 같은 이름의 활동이 둘이 된 뒤 — 2학기 실적을 따로 추가해 두고, 그것을 고쳐 시트 이름을 또 바꿔 낸 파일을 올린다.
    // 처음 것(1학기)하고만 맞대면 「같은 줄 0건 → 따로 추가」 가 골라져 2학기 줄이 두 번 올라간다 → 가장 많이 겹치는 것(2학기)과 맞댄다
    const p0 = await open2(FILE_W2);
    const box0 = (await p0.textContent('#upAdded')).replace(/\s+/g, ' ');
    check('(준비) 2학기 실적 — 기존(1학기)과 겹치는 줄이 없어 「따로 추가」 가 골라져 있다', /같은 줄 0건/.test(box0) && await p0.isChecked('#upAdded input[type=radio][value="new"]'), box0);
    await p0.click('#upGo'); await done(p0);
    const two = await p0.evaluate(() => window.__FS__);
    await p0.context().close();
    check('(준비) 같은 이름의 활동이 둘(1학기 3건 · 2학기 3건)', two['saenggibu/meta'].activities.map(a => `${a.sheet}:${a.count}`).join(' / ') === '<누>창의(봉사실적):3 / 2학기 봉사활동 내역 (2):3',
      two['saenggibu/meta'].activities.map(a => `${a.sheet}:${a.count}`));
    STORE = JSON.parse(JSON.stringify(two));
    const p = await openAs(LEE); await p.waitForSelector('#upBtn'); await upload(p, FILE_W3);
    const box = (await p.textContent('#upAdded')).replace(/\s+/g, ' ');
    check('같은 이름의 기존 활동이 둘 — 가장 많이 겹치는 것(2학기)과 맞댄다: 같은 줄 2 · 이 파일에만 2 · 기존에만 1, 후보가 둘이었다고 알려 준다',
      box.includes('(2학기 봉사활동 내역 (2))와 활동명이 같습니다') && /같은 줄 2건/.test(box) && /이 파일에만 있는 줄 2건/.test(box) && /기존에만 있는 줄 1건/.test(box)
      && /같은 이름의 기존 활동이 2개/.test(box), box);
    check('— 「따로 추가」 가 미리 골라져 있지 않다(예전에는 1학기 것과 맞대어 같은 줄 0건 → 따로 추가)', !(await p.isChecked('#upAdded input[type=radio][value="new"]')));
    check('— 다른 하나(1학기)는 「이 파일에 없는 기존 자료 1개 — 그대로 둡니다」 로', (await txt(p, '#upMissing')).includes('기존 자료 1개') && (await txt(p, '#upMissing')).includes('그대로 둡니다'), await txt(p, '#upMissing'));
    await p.check('#upAdded input[type=radio][value="swap"]');
    await p.click('#upGo'); await done(p);
    const fs5 = await p.evaluate(() => window.__FS__), m5 = fs5['saenggibu/meta'];
    check('— 「이걸로 교체」 하면 2학기 것만 갈아 끼운다: 1학기 3건은 그대로 · 2학기는 4건(고친 줄 4시간 · 새 줄), 활동은 여전히 둘',
      m5.activities.map(a => `${a.sheet}:${a.count}`).join(' / ') === '<누>창의(봉사실적):3 / 2학기 봉사활동 내역 (3):4'
      && hoursOf(fs5, '1-1-1') === '2,3,3,1' && hoursOf(fs5, '1-1-2') === '2,3,4', [m5.activities.map(a => `${a.sheet}:${a.count}`), hoursOf(fs5, '1-1-1'), hoursOf(fs5, '1-1-2')]);
    check('오류 없음(같은 이름 둘)', p.errors.length === 0, p.errors);
    await p.context().close();
  }
  STORE = saved;
}
// 3-3c1b 한 칸에 회차가 줄바꿈으로 여러 개 — 줄 사이를 한 줄씩 띄어 쓴 칸. 신고(선생님 2026-12-22): 봉사활동 누가기록 표가 13줄로 쪼개지고
// 날짜 · 시간은 첫 줄에만 붙어 7시간이 1시간으로 세어졌다(「빈 줄은 무시하면 될 것 같은데」)
console.log('\n[회차 — 빈 줄을 끼워 쓴 칸]');
{
  const saved = STORE;
  STORE = { 'students/main': { students: ROSTER } };
  const p = await openAs(KIM);
  await p.waitForSelector('#upBtn');
  await upload(p, FILE_PJ); await p.click('#upGo'); await done(p);
  await p.click('#views [data-view="stu"]');
  await p.click('.cls-pc .cl-item[data-k="1-1"]');
  await p.click('#stus .stu[data-n="1"]');
  await p.waitForSelector('#stuOut .card.vol', { timeout: 8000 }).catch(() => {});
  const tb = await p.$$eval('#stuOut .card.vol table.neis tbody tr', trs => trs.map(tr => [...tr.cells].map(td => td.textContent.trim())));
  check('봉사활동 누가기록 표 — 7회차가 7줄로(13줄로 쪼개지지 않는다), 줄마다 날짜 · 내용 · 시간이 제 짝', tb.length === 7
    && tb.every((r, i) => r[0] === PJ_DAYS[i] && r[3] === PJ_WHAT[i] && r[6] === '1'), tb);
  check('— 시간 누계 7 · 표 머리의 건수와 총 시간도 7(예전에는 첫 줄의 1시간만 세었다)', tb.at(-1)?.[7] === '7'
    && (await txt(p, '#stuOut .card.vol .card-h .d')).includes('7건') && (await txt(p, '#stuOut .card.vol .card-h .d')).includes('총 7시간'), [tb.at(-1), await txt(p, '#stuOut .card.vol .card-h .d')]);
  await p.click('#volSplitBtn');
  const sh = await p.$$eval('#volSplit .sess thead th', ths => ths.map(t => t.textContent.trim()));
  const sr = await p.$$eval('#volSplit .sess tbody tr', trs => trs.map(tr => [...tr.cells].map(td => td.textContent.trim())));
  check('「활동별로 나눠 보기」 의 회차 표 — 활동내용 칸도 회차마다 들어간다(빈 줄 때문에 표에서 빠지지 않는다): 7줄',
    sh.join() === '회차,교시,시작일자,요일,활동내용,시간' && sr.length === 7 && sr.every((r, i) => r[2] === PJ_DAYS[i] && r[4] === PJ_WHAT[i] && r[5] === '1'), [sh, sr]);
  check('오류 없음(빈 줄을 끼워 쓴 칸)', p.errors.length === 0, p.errors);
  await p.context().close();
  STORE = saved;
}
// 3-3c2 예전 합본의 시트(차수 붙음)를 부서가 차수 없이 다시 낸다 — 같은 활동으로 바뀌고 목록 자리도 그대로
{
  const p = await openAs(LEE);
  await p.waitForSelector('#upBtn');
  const m0 = await p.evaluate(() => window.__FS__['saenggibu/meta']);
  const old = m0.activities.find(a => a.sheet === '<자>생활(학생회 임원)-2차');
  const at0 = m0.order.indexOf(old.id);
  await upload(p, FILE_K4);
  check('차수를 뗀 이름으로 짝 — 「내용이 바뀜」(새로 추가 아님)', (await txt(p, '#upChanged')).includes('학생회 임원') && !(await p.$('#upAdded')));
  await p.click('#upGo'); await done(p);
  const m1 = await p.evaluate(() => window.__FS__['saenggibu/meta']);
  const nw = m1.activities.find(a => a.sheet === '<자>생활(학생회 임원)');
  check('— 옛 시트는 빠지고, 목록 가운데 자리 그대로(끝으로 밀리지 않음)', nw && !m1.activities.some(a => a.id === old.id)
    && m1.order.indexOf(nw.id) === at0 && at0 < m1.order.length - 1, [at0, nw && m1.order.indexOf(nw.id), m1.order.length]);
  await keep(p);
  await p.context().close();
}
// 3-3d 같이 올리는 때 — 다른 사람이 올리는 중이면 막고, 미리보기 뒤에 누가 먼저 올렸으면 다시 미리보기
{
  STORE['saenggibu/lock'] = { by: KIM, at: new Date().toISOString() };
  const p = await openAs(LEE);
  await p.waitForSelector('#upBtn');
  await upload(p, FILE_K1);
  await p.evaluate(() => { window.__OPS__ = { get: 0, set: 0, del: 0, w: [] }; });
  await p.click('#upGo'); await done(p);
  const ops = await p.evaluate(() => window.__OPS__);
  check('다른 선생님이 올리는 중이면 — 막고 아무것도 안 쓴다(그 잠금은 그대로)', (await txt(p, '#upMsg')).includes('kim 선생님이 올리는 중')
    && dataOps(ops).set === 0 && dataOps(ops).del === 0 && (await p.evaluate(() => window.__FS__['saenggibu/lock']?.by)) === KIM, await txt(p, '#upPanel'));
  await p.evaluate(k => { window.__FS__['saenggibu/lock'] = { by: k, at: new Date(Date.now() - 10 * 60 * 1000).toISOString() }; }, KIM);
  if (!(await p.$('#upGo'))) await upload(p, FILE_K1);
  await p.click('#upGo'); await done(p);
  check('잠금이 5분 넘게 묵었으면(창을 닫았거나 끊김) — 버려진 것으로 보고 올린다', (await p.textContent('#upPanel')).includes('올렸습니다')
    && !(await p.evaluate(() => 'saenggibu/lock' in window.__FS__)));
  await upload(p, FILE_K2);
  await p.evaluate(() => { window.__FS__['saenggibu/meta'].at = 'someone-else'; });     // 미리보기 뒤에 누가 먼저 올림
  await p.click('#upGo'); await done(p);
  check('미리보기 뒤에 누가 먼저 올렸으면 — 쓰지 않고 「다시 미리보기」', (await txt(p, '#upMsg')).includes('다시 미리보기') && !!(await p.$('#upRetry')));
  if (await p.$('#upRetry')) await p.click('#upRetry'); else await upload(p, FILE_K2);
  await p.waitForSelector('#upGo');
  await p.click('#upGo'); await done(p);
  check('— 다시 미리보기 하면 올라간다', (await p.textContent('#upPanel')).includes('올렸습니다'));
  check('오류 없음(부서 올리기)', p.errors.length === 0, p.errors);
  await p.context().close();
  delete STORE['saenggibu/lock'];                // 이 묶음에서 심어 둔 잠금 — 뒤 검사로 넘기지 않는다
}
// 3-3d2 덜 끝난 업로드 — 위쪽 알림(「끝나지 않았습니다」 · 「올리는 중」), 다시 올리면 서버 문서와 맞대어 바로잡기.
// 서버 목록이 캐시에서만 읽히면(fromCache) 복구로 치지 않고 멈춘다(2026-10-31)
{
  const saved = STORE;
  STORE = JSON.parse(JSON.stringify(saved));
  // 쓰다가 멈춘 흔적 — 표시(쓰기 단계)만 있고 잠금은 없다. 학생 1-1-1 문서에 끊긴 업로드의 문안이 섞였고, 새 이름 조각 하나가 남았다
  STORE['saenggibu/dirty'] = { id: 'op-dead', by: KIM, at: new Date(Date.now() - 60000).toISOString(), phase: 'write', file: 'dept-k9.xlsx' };
  STORE['saenggibuStu/1-1-1'] = { ...STORE['saenggibuStu/1-1-1'], items: [...(STORE['saenggibuStu/1-1-1'].items || []), { a: 'zzghost', b: '끊긴 업로드가 남긴 문안.' }] };
  STORE['saenggibuAct/zzghost.v1-1-0'] = { a: 'zzghost', g: 1, k: 0, rows: [] };
  const FILE_FIX = await oneSheet('dept-fix.xlsx', [['<자>교무(복구 확인)', [...readHead('복구 확인'), [1, 1, 2, '박나래', '복구를 확인하는 문안.']]]]);
  const p = await openAs(LEE);
  await p.waitForSelector('#upBtn');
  await p.waitForFunction(() => !document.getElementById('sgbState').hidden).catch(() => {});
  const banner = await txt(p, '#sgbState');
  check('끝나지 않은 업로드 — 위쪽에 「지난 업로드가 끝나지 않았습니다」(누가 · 어느 파일) · 다시 올리면 바로잡는다는 안내',
    await p.isVisible('#sgbState') && banner.includes('지난 업로드가 끝나지 않았습니다') && banner.includes('kim') && banner.includes('dept-k9.xlsx')
    && banner.includes('다시 올리면'), banner);
  await upload(p, FILE_FIX);
  check('미리보기 — 「이번에 서버 문서를 모두 읽어 맞댄 뒤 올립니다」', (await txt(p, '#upFix')).includes('서버 문서를 모두 읽어 맞댄'), await txt(p, '#upFix'));
  await p.evaluate(() => { window.__SCAN_CACHE__ = true; window.__OPS__ = { get: 0, set: 0, del: 0, w: [] }; });
  await p.click('#upGo'); await done(p);
  const ops1 = await p.evaluate(() => window.__OPS__);
  check('서버 목록이 캐시에서만 읽힘 — 멈추고 자료는 하나도 안 바꾼다(표시·남은 조각 그대로, 알림 그대로)',
    (await txt(p, '#upMsg')).includes('복구를 멈췄습니다') && dataOps(ops1).set === 0 && dataOps(ops1).del === 0
    && await p.evaluate(() => !!window.__FS__['saenggibu/dirty'] && !!window.__FS__['saenggibuAct/zzghost.v1-1-0'] && !window.__FS__['saenggibu/lock'])
    && await p.isVisible('#sgbState'), await txt(p, '#upMsg'));
  await p.evaluate(() => { window.__SCAN_CACHE__ = false; });
  await p.click('#upGo');
  await p.waitForFunction(() => document.getElementById('upPanel').textContent.includes('올렸습니다'), null, { timeout: 15000 }).catch(() => {});
  const after = await p.evaluate(() => window.__FS__);
  check('다시 누르면 — 「바로잡았습니다」, 표시·남은 조각·끊긴 문안이 사라지고 새 활동은 들어간다',
    (await txt(p, '#upPanel')).includes('바로잡았습니다') && !after['saenggibu/dirty'] && !after['saenggibuAct/zzghost.v1-1-0']
    && !JSON.stringify(after['saenggibuStu/1-1-1']).includes('끊긴 업로드') && JSON.stringify(after['saenggibuStu/1-1-2']).includes('복구를 확인하는 문안'), await txt(p, '#upPanel'));
  check('— 위쪽 알림이 사라지고, 올린 기록에 「지난 업로드 바로잡음」', !(await p.isVisible('#sgbState')) && after['saenggibu/log']?.items?.[0]?.recovered === true);
  check('오류 없음(바로잡기)', p.errors.length === 0, p.errors);
  await p.context().close();
  // 올리는 중 — 그 작업의 잠금이 살아 있으면 「올리는 중」(지금 보는 학생 자료가 잠깐 섞여 보일 수 있다)
  STORE = JSON.parse(JSON.stringify(after));
  STORE['saenggibu/dirty'] = { id: 'op-live', by: KIM, at: new Date().toISOString(), phase: 'write', file: 'dept-k9.xlsx' };
  STORE['saenggibu/lock'] = { id: 'op-live', by: KIM, at: new Date().toISOString(), since: new Date().toISOString() };
  const q = await openAs(LEE);
  await q.waitForSelector('#upBtn');
  await q.waitForFunction(() => !document.getElementById('sgbState').hidden).catch(() => {});
  const b2 = await txt(q, '#sgbState');
  check('올리는 중 — 위쪽에 「kim 선생님이 자료를 올리는 중입니다」 · 섞여 보일 수 있다는 말 · 「새로 보기」', await q.isVisible('#sgbState')
    && b2.includes('kim 선생님이 자료를 올리는 중입니다') && b2.includes('섞여 보일 수') && !!(await q.$('#sgbStateRe'))
    && await q.$eval('#sgbState', e => e.classList.contains('busy')), b2);
  // 끝났다(표시·잠금이 사라짐) → 「새로 보기」 를 누르면 알림이 사라진다
  await q.evaluate(() => { delete window.__FS__['saenggibu/dirty']; delete window.__FS__['saenggibu/lock']; });
  await q.click('#sgbStateRe');
  await q.waitForFunction(() => document.getElementById('sgbState').hidden).catch(() => {});
  check('— 끝난 뒤 「새로 보기」 를 누르면 알림이 사라진다', !(await q.isVisible('#sgbState')));
  await q.context().close();
  // 종합검색 안(한 학생만 보기)에도 같은 알림 — 끝나지 않음
  STORE['saenggibu/dirty'] = { id: 'op-dead', by: KIM, at: new Date().toISOString(), phase: 'write', file: 'dept-k9.xlsx' };
  delete STORE['saenggibu/lock'];
  const ctx = await b.newContext({ viewport: { width: 900, height: 900 } });
  await ctx.route(ORIGIN + '/test/saenggibu.html*', r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HTML }));
  await ctx.route('https://www.gstatic.com/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB[r.request().url().split('/').pop()] || '' }));
  await ctx.route('https://teacher-api.pkh910518.workers.dev/**', r => r.fulfill({ status: 404, body: '' }));
  await ctx.route('https://fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await ctx.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await ctx.route('https://fonts.gstatic.com/**', r => r.abort());
  await ctx.addInitScript(([e, store]) => { window.__TEST_EMAIL__ = e; window.__FS__ = store; }, [LEE, STORE]);
  const em = await ctx.newPage();
  const emErr = []; em.on('pageerror', e => emErr.push(e.message));
  await em.goto(ORIGIN + '/test/saenggibu.html?in=1&embed=1&k=1-1-1');
  await em.waitForFunction(() => !document.getElementById('sgbState').hidden, null, { timeout: 8000 }).catch(() => {});
  check('종합검색 안(한 학생만 보기)에도 「지난 업로드가 끝나지 않았습니다」', (await txt(em, '#sgbState')).includes('지난 업로드가 끝나지 않았습니다') && !emErr.length, emErr);
  await ctx.close();
  STORE = saved;                               // 이 묶음에서 만든 흔적은 뒤 검사로 넘기지 않는다
}
// 3-3e 차수를 떼면 이름이 같은 시트 둘 — 알려 주고 따로 올린다
{
  const p = await openAs(LEE);
  await p.waitForSelector('#upBtn');
  await upload(p, FILE_CL);
  const cl = (await p.$('#upClash')) ? await p.textContent('#upClash') : '';
  check('「차수를 떼면 이름이 같은 시트」 경고 — 두 시트 이름과 괄호 안에 쓰라는 안내', cl.includes('교무(강연)-1차') && cl.includes('교무(강연)-2차') && cl.includes('괄호 안에'), cl);
  check('— 하나로 묶지 않고 둘 다 「새로 추가」', (await p.textContent('#upAdded')).includes('새로 추가 2'));
  await p.context().close();
}
// 3-3f 관리(선생님만) — 바로 고치기 · 원래대로 · 통째로 지우기 · 기록
{
  const p = await openAs(ADMIN);
  await p.waitForSelector('#admBtn');
  check('관리자에게만 「⚙ 관리」', await p.isVisible('#admBtn'));
  await p.click('#admBtn');
  await p.waitForSelector('.adm-tb');
  const tb = await p.textContent('.adm-tb');
  check('관리 목록 — 활동·창체 일정과 올린 사람(lee · 관리자)', tb.includes('독서 토론') && tb.includes('창체 일정') && tb.includes('lee') && tb.includes('관리자'), tb.slice(0, 300));
  check('최근 올린 기록 — 누가 · 어느 파일', (await txt(p, '#admLog')).includes('dept-k'), (await txt(p, '#admLog')).slice(0, 200));
  const meta0 = await p.evaluate(() => window.__FS__['saenggibu/meta']);
  const target = meta0.activities.find(a => a.sheet === '<자>생활(학생회 임원)');
  await p.click(`.adm-ed[data-id="${target.id}"]`);
  await p.fill('.adm-edit [data-f="title"]', '학생자치회 임원');
  await p.fill('.adm-edit [data-f="dept"]', '학생자치부');
  await shot(p, '#admPanel', '4-admin-edit');
  await p.click('#admSave');
  await adminDone(p, '고쳤습니다');
  let raw = (await p.evaluate(() => window.__FS__['saenggibu/meta'])).activities.find(a => a.id === target.id);
  check('고치기 — 원본 칸은 그대로, 고친 칸만 따로(활동명·부서)', raw.title === '학생회 임원' && raw.fix?.title === '학생자치회 임원'
    && raw.fix?.dept === '학생자치부' && Object.keys(raw.fix).length === 2, [raw, await txt(p, '#admEdMsg'), await txt(p, '#admMsg'), p.errors]);
  check('— 관리 목록에 고친 값과 ✏ 표시', (await p.textContent(`tr[data-id="${target.id}"]`)).includes('학생자치회 임원') && !!(await p.$(`tr[data-id="${target.id}"] .fixed`)));
  await p.click('#views [data-view="act"]');
  await p.waitForFunction(() => document.getElementById('body').textContent.includes('학생자치회 임원'), null, { timeout: 5000 }).catch(() => {});
  check('— 화면(활동별)에 고친 활동명', (await p.textContent('#body')).includes('학생자치회 임원'));
  await p.click(`.adm-ed[data-id="${target.id}"]`);
  check('다시 열면 「원래: 학생회 임원」', (await p.textContent('.adm-edit')).includes('원래: 학생회 임원'));
  await p.click('#admReset');
  await adminDone(p, '원래대로');
  raw = (await p.evaluate(() => window.__FS__['saenggibu/meta'])).activities.find(a => a.id === target.id);
  check('「원래대로」 — 고침이 지워진다', !raw.fix, raw);
  await p.click(`.adm-ed[data-id="${target.id}"]`);                // 다시 고쳐 둔다(아래 다시 올리기에서 남는지 본다)
  await p.fill('.adm-edit [data-f="title"]', '학생자치회 임원');
  await p.click('#admSave');
  await adminDone(p, '고쳤습니다');
  const m1 = await p.evaluate(() => window.__FS__['saenggibu/meta']);
  const rd = m1.activities.find(a => a.sheet === '<자>교무(독서토론 활동)');
  await p.check(`.adm-ck[data-id="${rd.id}"]`);
  let asked = '';
  p.once('dialog', d => { asked = d.message(); d.accept(); });
  await p.click('#admDel');
  await p.waitForFunction(() => /지웠습니다|실패/.test(document.getElementById('admMsg')?.textContent || ''));
  const m2 = await p.evaluate(() => window.__FS__['saenggibu/meta']);
  const keys = await p.evaluate(() => Object.keys(window.__FS__));
  check('통째로 지우기 — 확인 창, 목록·활동 문서·양식에서 빠진다', asked.includes('1개를 지웁니다') && asked.includes('독서 토론')
    && !m2.activities.some(a => a.id === rd.id) && !keys.some(k => k.startsWith(`saenggibuAct/${rd.id}`)) && !keys.some(k => k.startsWith(`saenggibu/fmt-${rd.id}`)), [asked, await txt(p, '#admMsg')]);
  check('— 학생 문서에서도 빠진다(1-1-1)', !((await p.evaluate(() => window.__FS__['saenggibuStu/1-1-1']))?.items || []).some(i => i.a === rd.id));
  check('— 나머지는 그대로(활동 하나만 줄고, 고친 값도 남는다)', m2.activities.length === m1.activities.length - 1
    && m2.activities.find(a => a.id === target.id)?.fix?.title === '학생자치회 임원');
  check('— 기록에 「지움 독서 토론」', (await txt(p, '#admLog')).includes('지움 독서 토론'), (await txt(p, '#admLog')).slice(0, 300));
  check('오류 없음(관리)', p.errors.length === 0, p.errors);
  await keep(p);
  await p.context().close();
}
// 3-3g 부서가 틀린 이름 그대로 같은 파일을 다시 올려도 — 선생님이 고친 값이 남는다
{
  const p = await openAs(LEE);
  await p.waitForSelector('#upBtn');
  check('다른 교사에게는 「⚙ 관리」 가 없다', !(await p.isVisible('#admBtn')));
  await upload(p, FILE_K4);
  await p.click('#upGo'); await done(p);
  const a = (await p.evaluate(() => window.__FS__['saenggibu/meta'])).activities.find(x => x.sheet === '<자>생활(학생회 임원)');
  check('다시 올려도 고친 활동명이 남는다(원본 칸은 파일 그대로)', a?.fix?.title === '학생자치회 임원' && a.title === '학생회 임원', a);
  await keep(p);
  await p.context().close();
}
// 3-3h 추가·수정 꼬리표 — 화면에서. 본 것은 선생님마다 브라우저에 기억한다
{
  const m = STORE['saenggibu/meta'];
  const off = m.activities.find(a => a.sheet === '<자>생활(학생회 임원)');                 // 8일 전에 바뀜 — 안 본 사람에겐 보여야
  off.since = new Date(Date.now() - 20 * 864e5).toISOString(); off.upd = new Date(Date.now() - 8 * 864e5).toISOString();
  const flex = m.activities.find(a => a.sheet.includes('수업량'));
  // 로봇은 이 검사에서 올린 뒤 곧 고쳐 올렸다 — 처음 올린 지 1주일 안이면 다시 올려도 NEW 라(선생님 2026-12-03), 「수정」 을 보려고 처음 올린 때를 20일 전으로
  m.activities.find(a => a.sheet.includes('로봇')).since = new Date(Date.now() - 20 * 864e5).toISOString();
  delete flex.since; delete flex.upd; delete flex.by;                                      // 날짜 없는 옛 기록
  const rbId = m.activities.find(a => a.sheet.includes('로봇')).id, mathId = m.activities.find(a => a.sheet.includes('수학')).id;
  const p = await openAs(KIM);
  await p.waitForSelector('.cls-pc .cl-item');
  // 반 목록의 빨간 점은 뺐다 — 거의 모든 반에 떠서 뜻이 없었다(선생님 요청 2026-10-28). 꼬리표는 활동·카드에만
  check('반 목록 — 추가·수정 빨간 점 없음', !(await p.$('.cl-item .fresh-dot')));
  await p.click('#views [data-view="act"]');
  await p.waitForSelector('#acts .act');
  const tagOf = async id => txt(p, `#acts .act[data-id="${id}"] .fresh`);
  // 「추가」 꼬리표는 당분간 감춘다(선생님 2026-10-30 「보조자료 업로드됐을 때 추가 생기는 거 — 당분간 안 보이게」, SGB_FRESH_NEW). 「수정」 은 그대로
  check('활동 목록 — 처음 올라온 것은 꼬리표 없음(「추가」 는 당분간 감춤), 바뀐 것 「수정」, 날짜 없는 옛 기록도 없음',
    (await tagOf(mathId)) === '' && (await tagOf(rbId)) === '수정' && (await tagOf(flex.id)) === '' && !(await p.$('.fresh.new')), [await tagOf(mathId), await tagOf(rbId), await tagOf(flex.id)]);
  check('— 8일 전에 바뀌었고 아직 안 봤으면 빨간 점(이 반 담임이 아니라서 — 담임이면 「수정」 그대로)', !!(await p.$(`#acts .act[data-id="${off.id}"] .fresh.dot`)) && (await tagOf(off.id)) === '');
  // 올린 날 · 고친 날 + 최근 순(선생님 2026-11-30 「언제 올라왔는지 언제 수정됐는지 · 정렬도 최종 수정 혹은 입력 기준」)
  {
    const order = await p.$$eval('#acts .act', bs => bs.map(b => b.dataset.id));
    const at = id => { const a = m.activities.find(x => x.id === id); return Date.parse(a.upd || a.since || '') || 0; };
    check('최근 순(기본) — 마지막으로 올리거나 고친 때가 늦은 것부터, 날짜 없는 옛 기록은 맨 뒤',
      order.every((id, i) => i === 0 || at(order[i - 1]) >= at(id)) && order.at(-1) === flex.id && !(await p.$('#acts .acts-grp')), order.map(at));
    const offWhen = await txt(p, `#acts .act[data-id="${off.id}"] .when`);
    check('— 줄마다 「올림 날짜」, 바뀐 것은 「수정 날짜」 도', /^올림 \d+\/\d+ \d\d:\d\d · 수정 \d+\/\d+ \d\d:\d\d$/.test(offWhen), offWhen);
    check('— 처음 올라온 뒤 안 바뀐 것은 「올림」 만, 날짜 없는 옛 기록은 날짜 줄 없음',
      /^올림 [^·]+$/.test(await txt(p, `#acts .act[data-id="${mathId}"] .when`)) && !(await p.$(`#acts .act[data-id="${flex.id}"] .when`)));
    check('— 묶음 머리가 없으니 영역 칩을 줄마다', !!(await p.$(`#acts .act[data-id="${mathId}"] small .tag`)));
    await p.click('#actSort [data-s="area"]');
    check('「영역 순」 — 예전처럼 영역 묶음 머리, 줄의 영역 칩은 없음',
      !!(await p.$('#acts .acts-grp')) && !(await p.$('#acts .act small .tag')) && (await p.$$('#acts .act')).length === order.length);
    await p.click('#actSort [data-s=""]');
    check('「최근 순」 으로 돌아온다', !(await p.$('#acts .acts-grp')) && (await p.$$eval('#acts .act', bs => bs.map(b => b.dataset.id))).join() === order.join());
  }
  await shot(p, '.p-acts', '5-fresh-tags');
  await p.click('#freshTg');
  const ids = await p.$$eval('#acts .act', bs => bs.map(b => b.dataset.id));
  check('「수정만」 — 꼬리표 있는(바뀐) 활동만 남는다, 처음 올라온 것은 빠진다', !ids.includes(flex.id) && ids.includes(off.id) && !ids.includes(mathId)
    && /^수정만 \d+$/.test(await txt(p, '#freshTg')), [ids, await txt(p, '#freshTg')]);
  await p.click('#freshTg');
  await p.click(`#acts .act[data-id="${off.id}"]`);
  await p.waitForFunction(() => (document.querySelector('#actOut .card-h')?.textContent || '').includes('학생자치회'), null, { timeout: 8000 }).catch(() => {});
  check('활동을 열면 그때는 꼬리표가 보인다', (await txt(p, '#actOut .card-h')).includes('수정'), await txt(p, '#actOut .card-h'));
  await p.click('#views [data-view="stu"]');
  await p.click('#views [data-view="act"]');
  await p.waitForSelector('#acts .act');
  check('— 1주일이 지난 그 활동은 열어 봤으니 표시가 없다(담임이 아닌 선생님)', !(await p.$(`#acts .act[data-id="${off.id}"] .fresh`)));
  check('— 7일 안의 안 연 활동은 「수정」 그대로', (await tagOf(rbId)) === '수정');
  {
    // 다음 날(가짜 시계) — 이 기기의 기억(sgbSeen)을 그대로 들고 하루 뒤에 열어도 되살아나지 않는다
    const seen = await p.evaluate(() => localStorage.getItem('sgbSeen'));
    const p2 = await openAs(KIM);
    await p2.evaluate(v => localStorage.setItem('sgbSeen', v), seen);
    await p2.context().clock.setFixedTime(new Date(Date.now() + 864e5));
    await p2.reload();
    await skipHome(p2);
    await p2.click('#views [data-view="act"]');
    await p2.waitForSelector('#acts .act');
    check('— 다음 날 열어도 그 활동의 표시는 없다(어제 본 것)', !(await p2.$(`#acts .act[data-id="${off.id}"] .fresh`)));
    await p2.context().close();
  }
  await p.click('#views [data-view="stu"]');
  await p.click('.cls-pc .cl-item[data-k="1-1"]');
  await p.click('#stus .stu[data-n="1"]');
  await p.waitForSelector('#stuOut .card');
  check('학생 카드에도 꼬리표(1-1-1 — 「수정」 만, 「추가」 는 없음)', (await p.$$('#stuOut .card .fresh.mod')).length > 0 && !(await p.$('#stuOut .fresh.new')));
  // 학생 기준(선생님 2026-11-30) — 로봇 활동은 1-1-1 줄만 바뀌었다. 1-1-2 는 자기 줄이 그대로라 「수정」 이 없어야
  check('— 1-1-1 로봇 카드에 「수정」(그 학생 줄이 바뀜)', !!(await p.$(`#stuOut .card[data-a="${rbId}"] .fresh.mod`)));
  if (process.env.SGB_SHOTS){
    await p.setViewportSize({ width: 1440, height: 900 });
    const sd = '#stuOut .card details.self';
    if (await p.$(sd)){ await p.click(`${sd} > summary`); await p.mouse.move(0, 0); }
    await p.setViewportSize({ width: 1440, height: 1020 });
    await p.evaluate(() => { document.getElementById('stuOut').scrollTop = 0; });
    await p.waitForTimeout(200);
    await markShot(p, '#stuPanes', 'm-stu', [['#stus .stu.on .fresh', 1], [`#stuOut .card[data-a="${rbId}"] .card-h .fresh`, 2], [`${sd} > summary`, 3], [`${sd} [data-copy-self]`, 4]]);
    if (await p.$(sd)) await p.click(`${sd} > summary`);
    await p.evaluate(() => { document.getElementById('stuOut').scrollTop = 0; });
    await p.click('#stuPrint > summary'); await p.mouse.move(0, 0);
    await p.waitForSelector('#stuPrint .pr-menu', { state: 'visible' });
    { const m = await rectOf(p, '#stuPrint .pr-menu'), b = await rectOf(p, '#stuPrint > summary');
      const x = Math.min(m.x, b.x) - 30, y = b.y - 30;
      await markShot(p, null, 'm-print', [['#stuPrint > summary', 1], ['#stuPrint [data-sp="one"]', 2], ['#stuPrint [data-sp="all"]', 3], ['#stuPrint .pm-opts', 4]],
        { x, y, width: Math.max(m.x + m.width, b.x + b.width) + 30 - x, height: m.y + m.height + 30 - y }); }
    await p.click('#stuPrint > summary');
    await p.setViewportSize({ width: 1100, height: 900 });
  }
  await p.click('#stus .stu[data-n="2"]');
  await p.waitForFunction(id => (document.querySelector(`#stuOut .card[data-a="${id}"]`)?.dataset.b || '').includes('태그'), rbId, { timeout: 8000 }).catch(() => {});
  check('학생 기준 — 같은 활동이 바뀌었어도 1-1-2 는 자기 줄이 그대로라 「수정」 없음(카드 · 참여한 활동 목록)',
    !!(await p.$(`#stuOut .card[data-a="${rbId}"]`)) && !(await p.$(`#stuOut .card[data-a="${rbId}"] .fresh`))
    && !(await p.$(`#sActs [data-go="${rbId}"] .fresh`)), await txt(p, `#stuOut .card[data-a="${rbId}"] .card-h`));
  check('오류 없음(꼬리표)', p.errors.length === 0, p.errors);
  await p.context().close();
}
// 3-3h2 첫 화면(안내판, 선생님 2026-12-01) — 열 때마다 먼저: 새 소식(맨 위) · 시작 단추 · 지난번 보던 곳(누르면 감).
// 담임은 우리 반 바뀐 학생, 부서·교과는 내가 올린 활동 · 내 활동 확인 필요, 관리자는 확인 필요 전체. 폰은 간단히
{
  const m = STORE['saenggibu/meta'];
  const rb = m.activities.find(a => a.sheet.includes('로봇')), off = m.activities.find(a => a.sheet === '<자>생활(학생회 임원)');
  const kimActs = m.activities.filter(a => a.by === KIM);
  const roles0 = STORE['acl/gradeRoles'];
  STORE['acl/gradeRoles'] = { managers: [], homerooms: { [KIM]: '1-1' } };   // 김 선생님 = 1학년 1반 담임(이 검사 동안만)
  const p = await openAs(KIM, { home: true });
  await p.waitForSelector('#home');
  check('열면 안내판이 먼저 — 위쪽 탭은 「🏠 처음」, 학생 명단·활동 목록은 아직 없음',
    (await p.getAttribute('#views button.on', 'data-view')) === 'home' && (await txt(p, '#views button.on')).includes('처음') && !(await p.$('#stus')) && !(await p.$('#acts')) && (await txt(p, '#home')).includes('새 소식'));
  const acts = await p.$$eval('#hmActs [data-act]', bs => bs.map(b => b.dataset.act));
  check('새 소식 — 최근 7일 안에 올라오거나 바뀐 활동(로봇 수정), 8일 전에 바뀐 것은 없음', acts.includes(rb.id) && !acts.includes(off.id)
    && (await txt(p, `#hmActs [data-act="${rb.id}"]`)).includes('수정'), acts);
  await p.waitForFunction(() => document.querySelector('#hmStatStu strong')?.textContent !== '…', null, { timeout: 8000 }).catch(() => {});
  check('맨 위 파란 요약 — 바뀐 활동 수 · 우리 반 바뀐 학생 수(1명)', (await txt(p, '#hmStatAct strong')) === String(acts.length) && (await txt(p, '#hmStatStu strong')) === '1'
    && !(await p.$('#hmMis')), [await txt(p, '#hmStatAct'), await txt(p, '#hmStatStu')]);
  check('— 처음 연 기기라 「새」 없이 「최근 7일」 안내', !(await p.$('#hmActs .hm-item.new')) && (await txt(p, '.hm-hero .hm-sub')).includes('최근 7일'));
  await p.waitForSelector('#hmStus .hm-stu, #hmStus .hm-none', { timeout: 8000 }).catch(() => {});
  const stus = await p.$$eval('#hmStus [data-stu]', bs => bs.map(b => b.dataset.stu));
  check('담임 — 「우리 반(1학년 1반)에서 바뀐 학생」 은 자기 줄이 바뀐 1-1-1 만(1-1-2 는 없음)', stus.join() === '1-1-1'
    && (await txt(p, '#hmStus h3')).includes('1학년 1반'), [stus, await txt(p, '#hmStus')]);
  check('시작 단추 — 우리 반 보기(1학년 1반) · 학생별 · 활동별 · 우리 반 생기부(「내 활동 보기」 · 「내가 올린 활동」 칸은 뺐다)',
    (await txt(p, '.hm-btns [data-go="myclass"]')).includes('1학년 1반') && !!(await p.$('[data-go="stu"]')) && !!(await p.$('[data-go="act"]'))
    && !!(await p.$('[data-go="cls"]')) && !(await p.$('[data-go="myact"]')) && !(await p.$('#hmMine')));
  check('처음 쓰는 기기 — 「지난번에 보던 곳」 없이 「처음이신가요?」(화면마다 쓰임)', !(await p.$('#hmResume')) && (await txt(p, '#hmGuide')).includes('처음이신가요')
    && (await p.$$('#hmGuide .hm-tip')).length === 4);
  // 줄 맞춤(선생님 2026-12-01) — 왼쪽 목록 줄 | 오른쪽 시작하기 · (지난번 보던 곳) · 처음이신가요 줄. 좌우 끝 · 위아래 끝이 맞는다
  const rects = ks => p.evaluate(ks => Object.fromEntries(ks.map(k => { const r = document.querySelector(k).getBoundingClientRect();
    return [k, { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), h: Math.round(r.height) }]; })), ks);
  {
    const R = await rects(['#hmStus', '#hmActs', '.hm-go', '#hmGuide', '.hm-hero']);
    check('카드 줄 맞춤 — 왼쪽에 우리 반 · 최근 활동(위아래), 오른쪽에 시작하기 · 처음이신가요(위아래), 두 줄의 위 끝 · 아래 끝 · 바깥 끝이 맞는다',
      R['#hmStus'].l === R['#hmActs'].l && R['#hmStus'].r === R['#hmActs'].r && R['#hmActs'].t > R['#hmStus'].b
      && R['.hm-go'].l === R['#hmGuide'].l && R['.hm-go'].r === R['#hmGuide'].r && R['#hmGuide'].t > R['.hm-go'].b && R['.hm-go'].l > R['#hmStus'].r
      && R['.hm-go'].t === R['#hmStus'].t && R['#hmGuide'].b === R['#hmActs'].b && R['.hm-hero'].l === R['#hmStus'].l && R['.hm-hero'].r === R['.hm-go'].r, R);
    const tags = await p.$$eval('#hmActs .hm-grp', ls => ls.map(l => l.dataset.tag));
    const ORDER = ['자', '동', '진', '개', '누', '행'], rk = t => { const i = ORDER.indexOf(t); return i < 0 ? 99 : i; };
    check('최근 바뀐 활동 — 영역끼리 묶어 영역 머리 줄(자 · 동 · 진 · 개 · 누 · 행 차례), 같은 영역은 한 번만', tags.length > 0 && tags.every((t, i) => i === 0 || rk(tags[i - 1]) < rk(t)), tags);
  }
  {
    const [tab] = await Promise.all([p.context().waitForEvent('page', { timeout: 5000 }).catch(() => null), p.click('#hmGuide [data-go="manual"]')]);
    check('— 「📖 사용설명서 보기」 단추 → 설명서가 열리고(앱 밖이면 새 탭) 안내판은 그대로', !!tab && tab.url().includes('saenggibu-manual.html') && !!(await p.$('#home')), tab?.url());
    if (tab) await tab.close();
  }
  check('글씨 대비 — 주요 단추 · 「새」 표시는 진한 파랑(#0070CC, 흰 글씨 5:1), 요약 카드도 진한 파랑부터(GPT 검토 2026-12-01)',
    await p.evaluate(() => getComputedStyle(document.querySelector('.hm-btn.pri')).backgroundColor === 'rgb(0, 112, 204)'
      && getComputedStyle(document.querySelector('.hm-hero')).backgroundImage.includes('rgb(0, 112, 204)')));
  await shot(p, '#home', '7-home');
  {
    const n = Number(await txt(p, '#hmStatAct strong'));
    await p.click('#hmStatAct');
    await p.waitForSelector('#acts .act');
    const ids = await p.$$eval('#acts .act', bs => bs.map(b => b.dataset.id));
    check(`「바뀐 활동 ${n}」 을 누르면 활동별에 그 ${n}개만(안내판 목록과 같은 활동) · 맨 위가 골라짐`, ids.length === n && ids.every(id => acts.includes(id))
      && (await p.getAttribute('#acts .act.on', 'data-id')) === ids[0] && (await txt(p, '#onlyTg')).includes(`${n}개만`), [n, ids]);
    await p.waitForSelector('#actOut .card, #actOut .empty', { timeout: 8000 }).catch(() => {});
    check('— 반 거름은 풀린 채(「이 반에는 없습니다」 없이)', await p.evaluate(() => JSON.parse(localStorage.getItem('ynhs-sgb')).ac === '') && !(await txt(p, '#actOut')).includes('이 반에는'));
    await p.click('#onlyTg');
    await p.waitForFunction(n => document.querySelectorAll('#acts .act').length > n, n, { timeout: 5000 }).catch(() => {});
    check('— 「✕」 를 누르면 모든 활동', (await p.$$('#acts .act')).length === m.activities.length && !(await p.$('#onlyTg')));
    await p.click('#homeTab');
    await p.waitForSelector('#home');
  }
  await p.click('#hmStus [data-stu="1-1-1"]');
  await p.waitForSelector('#stuOut .card');
  check('바뀐 학생을 누르면 그 학생(1-1-1) 학생별 화면, 안내판은 닫힌다', !(await p.$('#home')) && (await p.getAttribute('#views button.on', 'data-view')) === 'stu'
    && !!(await p.$('#stus .stu.on[data-n="1"]')));
  // 다시 열면 — 안내판이 또 먼저, 지난번 보던 곳은 「이어서 보기」 를 눌러야 간다. 지난번 연 때보다 뒤에 바뀐 것은 「새」
  check('지난번 연 때는 계정마다 따로 남긴다(한 컴퓨터를 여러 선생님이 쓴다)', await p.evaluate(k => !!localStorage.getItem('ynhs-sgb-visit:' + k) && !localStorage.getItem('ynhs-sgb-visit'), KIM));
  await p.evaluate(([at, k]) => localStorage.setItem('ynhs-sgb-visit:' + k, new Date(Date.parse(at) - 60000).toISOString()), [rb.upd, KIM]);
  await p.reload();
  await p.waitForSelector('#home');
  check('다시 열어도 안내판 먼저(지난번 학생으로 저절로 가지 않음)', !(await p.$('#stuOut')) && (await txt(p, '#hmResume')).includes('1학년 1반 1번'), await txt(p, '#hmResume'));
  check('— 지난번 연 뒤 바뀐 활동은 진하게 「새」, 그 전 것은 흐리게', !!(await p.$(`#hmActs .hm-item.new[data-act="${rb.id}"] .hm-new`))
    && (await p.$$('#hmActs .hm-item:not(.new)')).length >= 0 && (await txt(p, '.hm-hero .hm-sub')).includes('지난번'));
  await p.waitForSelector('#hmStus .hm-stu', { timeout: 8000 }).catch(() => {});
  check('— 우리 반 바뀐 학생에도 「새」 · 번호 동그라미는 진한 파랑(흰 번호가 읽히게)', !!(await p.$('#hmStus .hm-stu.new[data-stu="1-1-1"]'))
    && (await p.evaluate(() => getComputedStyle(document.querySelector('#hmStus .hm-stu.new .hm-av')).backgroundImage)).includes('rgb(0, 112, 204)'));
  check('— 「새」 표시는 영어 NEW(선생님 2026-12-01 「새 말고 new」) — 줄 끝 · 요약 숫자 · 안내 문장', (await txt(p, '#hmActs .hm-new')) === 'NEW'
    && (await txt(p, '#hmStatAct em')).startsWith('NEW ') && (await txt(p, '.hm-hero .hm-sub')).includes('NEW') && !(await txt(p, '#home')).includes('「새」'));
  {
    const R = await rects(['#hmStus', '#hmActs', '.hm-go', '#hmResume', '#hmGuide']);
    check('— 다시 열면 오른쪽 줄이 시작하기 → 지난번에 보던 곳 → 처음이신가요(위에서 아래로), 좌우 끝 · 아래 끝이 맞는다',
      R['#hmResume'].l === R['.hm-go'].l && R['#hmResume'].r === R['.hm-go'].r && R['#hmGuide'].r === R['.hm-go'].r
      && R['#hmResume'].t > R['.hm-go'].b && R['#hmGuide'].t > R['#hmResume'].b && R['.hm-go'].t === R['#hmStus'].t && R['#hmGuide'].b === R['#hmActs'].b, R);
  }
  if (process.env.SGB_SHOTS){                     // 안내판 전체가 한 장에 들게 — 찍는 동안만 화면 스크롤 칸을 푼다
    await p.setViewportSize({ width: 1440, height: 1100 });
    await shot(p, '#home', '7-home-new');
    await markShot(p, '#home', 'm-home', [['.hm-hero', 1], ['#hmStus', 2], ['#hmActs', 3], ['.hm-go', 4], ['#hmResume', 5]]);
    await p.evaluate(() => document.documentElement.classList.add('dark'));
    await p.waitForTimeout(300);                  // 색이 바뀌는 동안(transition) 찍지 않게
    await shot(p, '#home', '7-home-dark');
    await p.evaluate(() => document.documentElement.classList.remove('dark'));
    await p.setViewportSize({ width: 1100, height: 900 });
  }
  await p.click('[data-go="resume"]');
  await p.waitForSelector('#stuOut .card');
  check('「이어서 보기」 → 지난번 학생(1-1-1)으로', (await p.getAttribute('#views button.on', 'data-view')) === 'stu' && !!(await p.$('#stus .stu.on[data-n="1"]')));
  await p.reload();
  await p.waitForSelector('#home');
  await p.click('#views [data-view="act"]');
  await p.waitForSelector('#acts .act');
  check('위쪽 탭을 눌러도 안내판을 벗어난다', !(await p.$('#home')));
  await p.click('#homeTab');
  await p.waitForSelector('#home');
  check('「🏠 처음」 을 누르면 언제든 안내판으로(탭도 「처음」)', (await p.getAttribute('#views button.on', 'data-view')) === 'home' && !(await p.$('#acts')));
  // 학생 자료를 못 읽으면(인터넷이 잠깐 끊김) 「0명」 이 아니라 「확인 못 함」 + 다시 확인(GPT 검토 2026-12-01)
  await p.context().addInitScript(() => { window.__FAIL_GET__ = r => String(r).startsWith('saenggibuStu/'); });
  await p.reload();
  await p.waitForSelector('#hmStus .hm-warn', { timeout: 8000 }).catch(() => {});
  check('학생 자료를 못 읽으면 숫자는 「?」 · 「확인 못 함」, 칸에 「읽지 못했습니다」 + 「다시 확인」(0명이라 하지 않음)',
    (await txt(p, '#hmStatStu strong')) === '?' && (await txt(p, '#hmStatStu')).includes('확인 못 함') && (await txt(p, '#hmStus')).includes('읽지 못했습니다')
    && !(await txt(p, '#hmStus')).includes('바뀐 학생이 없습니다') && !!(await p.$('#hmStus [data-go="restus"]')), [await txt(p, '#hmStatStu'), await txt(p, '#hmStus')]);
  await p.evaluate(() => { window.__FAIL_GET__ = null; });
  await p.click('#hmStus [data-go="restus"]');
  await p.waitForSelector('#hmStus .hm-stu', { timeout: 8000 }).catch(() => {});
  check('— 「다시 확인」 → 다시 읽어 1명(「새」 표시가 겹치지 않음)', (await txt(p, '#hmStatStu strong')) === '1' && !(await p.$('#hmStus .hm-warn'))
    && (await p.$$('#hmStatStu em')).length <= 1, await txt(p, '#hmStatStu'));
  check('오류 없음(안내판)', p.errors.length === 0, p.errors);
  await p.context().close();
  // 담임 아님 · 올린 활동 없음 — 우리 반 칸도, 「내가 올린 활동」 · 「내 활동 확인 필요」 칸도 없다(선생님 2026-12-01 「있을 때만」 — 지금은 관리자가 다 올린다)
  const q = await openAs('park@yeungnam.hs.kr', { home: true });
  await q.waitForSelector('#home');
  check('담임 아님 · 올린 활동 없음 — 우리 반 칸 · 내가 올린 활동 · 내 활동 확인 필요 칸 모두 없음(최근 바뀐 활동만)', !(await q.$('#hmStus')) && !(await q.$('[data-go="myclass"]'))
    && !(await q.$('#hmMine')) && !(await q.$('#hmMis')) && !(await q.$('[data-go="myact"]')) && !!(await q.$('#hmActs')));
  await q.context().close();
  // 내 활동 확인 필요 → 내가 올린 활동의 줄만 · 이름이 같은 활동은 시트 이름으로(GPT 검토 2026-12-01) — 가짜 자료를 잠깐 바꿔서
  {
    const m0 = structuredClone(m);
    const mis = (m.mismatch || []).filter(x => !x.moved);
    const xa = m.activities.find(a => !mis.some(x => x.a === a.id));
    if (mis.length >= 2 && xa){
      mis[0].a = xa.id; xa.by = KIM;               // 어긋난 줄이 없던 활동 하나를 김 선생님이 올렸고, 어긋난 줄 하나가 거기 있다고
      off.title = rb.fix?.title || rb.title; if (off.fix) delete off.fix.title;   // 관리자가 앱에서 고친 이름이 덮지 않게
      const k = await openAs(KIM, { home: true });
      await k.waitForSelector('#home');
      const nMine = mis.filter(x => m.activities.find(a => a.id === x.a)?.by === KIM).length;
      check(`내가 올린 활동에 어긋난 줄이 있으면 「내 활동 확인 필요 ${nMine}」`, (await txt(k, '#hmMis span')).includes('내 활동') && (await txt(k, '#hmMis strong')) === String(nMine) && nMine < mis.length, [await txt(k, '#hmMis'), nMine, mis.length]);
      await k.click('#hmMis');
      await k.waitForSelector('#chkAll', { timeout: 8000 }).catch(() => {});
      check(`— 누르면 확인 필요에 내 활동의 줄 ${nMine}건만(전체 ${mis.length}건 보기 단추)`, (await k.$$('table.chk tbody tr')).length === nMine
        && (await txt(k, '#chkAll')).includes(`${mis.length}건`), (await k.$$('table.chk tbody tr')).length);
      await k.click('#chkAll');
      await k.waitForFunction(n => document.querySelectorAll('table.chk tbody tr').length === n, mis.length, { timeout: 5000 }).catch(() => {});
      check('— 「전체 보기」 → 학교 전체 줄', (await k.$$('table.chk tbody tr')).length === mis.length && !(await k.$('#chkAll')));
      await k.click('#homeTab');
      await k.waitForSelector('#home');
      check(`이름이 같은 활동(「${rb.title}」 둘) — 안내판 줄에 시트 이름을 작게 붙인다`, (await txt(k, `#hmActs [data-act="${rb.id}"] .hm-sh`)).includes(rb.short || rb.sheet), await txt(k, `#hmActs [data-act="${rb.id}"]`));
      check('오류 없음(내 활동 확인 필요 · 같은 이름)', k.errors.length === 0, k.errors);
      await k.context().close();
    } else check('(내 활동 확인 필요 검사 자료 — 어긋난 줄 2개 넘게 · 어긋난 줄 없는 활동이 있어야)', false, mis.length);
    Object.assign(m, m0);
  }
  // 관리자 — 확인 필요 전체
  const nMis = (m.mismatch || []).filter(x => !x.moved).length;
  const ad = await openAs(ADMIN, { home: true });
  await ad.waitForSelector('#home');
  check(`관리자 — 요약에 「확인 필요(전체)」 ${nMis}`, (await txt(ad, '#hmMis span')).includes('전체')
    && (await txt(ad, '#hmMis strong')) === String(nMis) && !(await ad.$('#hmMine')) && !(await ad.$('[data-go="myact"]')), await txt(ad, '#hmMis'));
  if (nMis){ await ad.click('#hmMis'); await ad.waitForSelector('#views button.on[data-view="chk"]', { timeout: 8000 }).catch(() => {});
    check('— 「확인 필요 보기」 → 확인 필요 화면', (await ad.getAttribute('#views button.on', 'data-view')) === 'chk'); }
  {
    // 이번 배포(선생님 2026-12-02) — 관리 표의 「이번 배포」 칸에서 고르고 「지금 배포로 알리기」 → saenggibu/rel, 활동 목록에 NEW · 수정
    await ad.click('#admBtn');
    await ad.waitForSelector('#relBox');
    check('관리 — 「📣 이번 배포」, 처음엔 기준 없음(「평소에는 이대로」 안내도 없음), 표에 활동마다 「이번 배포」 칸(— · NEW · 수정)', (await txt(ad, '#relBox')).includes('기준이 없습니다') && !(await ad.$('#relHelp'))
      && (await ad.$$('#admPanel select.rel-pick')).length === m.activities.length + (m.schedules || []).length);
    await ad.selectOption(`#admPanel select.rel-pick[data-id="${math.id}"]`, 'new');
    await ad.selectOption(`#admPanel select.rel-pick[data-id="${off.id}"]`, 'mod');
    await ad.click('#relGo');
    await ad.waitForSelector('#relNow', { timeout: 8000 }).catch(() => {});
    const rel = await ad.evaluate(() => window.__FS__['saenggibu/rel']);
    check('— 「지금 배포로 알리기」 → 배포한 때와 고른 활동(NEW · 수정), 그 활동의 학생 표(명단 칩용)를 남긴다', rel?.new?.join() === math.id && rel?.mod?.join() === off.id && !!rel?.at
      && rel?.stu?.['1-1-1'] === 'new' && Object.values(rel?.stu || {}).includes('mod')
      && (await txt(ad, '#relNow')).includes('NEW 1 · 수정 1'), rel);
    check('— 기준이 켜져 있으면 「평소에는 이대로 두면 됩니다 · 올릴 때마다 누를 필요가 없습니다」 안내(선생님 2026-12-17 「올릴 때마다 해야 해? 이거 뭐고」)',
      (await txt(ad, '#relHelp')).includes('평소에는 이대로') && (await txt(ad, '#relHelp')).includes('올릴 때마다 누를 필요가 없습니다'), await txt(ad, '#relHelp'));
    await ad.click('#admClose');
    await ad.click('#views [data-view="act"]');
    await ad.waitForSelector('#acts .act');
    const tg = await ad.$$eval('#acts .act', bs => Object.fromEntries(bs.map(b => [b.dataset.id, b.querySelector('.fresh')?.textContent || ''])));
    check('— 활동 목록: 고른 것은 NEW · 수정(8일 전에 바뀐 것도), 고르지 않은 것 가운데 배포 앞의 것은 없음, 거르기 단추 「NEW·수정만」',
      tg[math.id] === 'NEW' && tg[off.id] === '수정' && (await txt(ad, '#freshTg')).startsWith('NEW·수정만'), tg);
    await ad.click('#views [data-view="stu"]');
    await ad.waitForSelector('#stus .stu[data-n="1"]');
    await ad.click('#stus .stu[data-n="1"]');
    await ad.waitForSelector(`#stuOut .card[data-a="${math.id}"]`, { timeout: 8000 }).catch(() => {});
    check('— 학생 화면: 「NEW」 로 고른 활동 카드와 참여한 활동 목록에 NEW(선생님 2026-12-02 「기록에는 왜 안 뜨냐」)',
      (await txt(ad, `#stuOut .card[data-a="${math.id}"] .card-h .fresh`)) === 'NEW' && (await txt(ad, `#sActs [data-go="${math.id}"] .fresh`)) === 'NEW',
      await txt(ad, `#stuOut .card[data-a="${math.id}"] .card-h`));
    // 봉사 — 활동별로 나눠 보지 않아도 누가기록 표의 줄마다 NEW(선생님 2026-12-02)
    const volA = m.activities.find(x => (x.tags || []).includes('누') && /봉사/.test((x.area || '') + x.title) && !/프로젝트/.test(x.sheet + x.title));
    if (volA){
      await ad.click('#admBtn');
      await ad.waitForSelector('#relBox');
      await ad.selectOption(`#admPanel select.rel-pick[data-id="${math.id}"]`, '');
      await ad.selectOption(`#admPanel select.rel-pick[data-id="${off.id}"]`, '');
      await ad.selectOption(`#admPanel select.rel-pick[data-id="${volA.id}"]`, 'new');
      await ad.click('#relGo');
      await ad.waitForFunction(() => (document.getElementById('relNow')?.textContent || '').includes('NEW 1 · 수정 0'), null, { timeout: 8000 }).catch(() => {});
      const vk = Object.keys((await ad.evaluate(() => window.__FS__['saenggibu/rel']))?.stu || {})[0] || '';
      const [vg, vc, vn] = vk.split('-');
      await ad.click('#admClose');
      await ad.click('#views [data-view="stu"]');
      await ad.waitForSelector(`#clsPane .cl-item[data-k="${vg}-${vc}"]`);
      await ad.click(`#clsPane .cl-item[data-k="${vg}-${vc}"]`);
      await ad.waitForSelector(`#stus .stu[data-n="${vn}"]`);
      await ad.click(`#stus .stu[data-n="${vn}"]`);
      await ad.waitForSelector('#stuOut .card.vol', { timeout: 8000 }).catch(() => {});
      const vr = await ad.$$eval('#stuOut .card.vol table.neis tbody tr', (trs, t) => trs.map(tr => [tr.title === t, tr.querySelector('.c-content .fresh')?.textContent || '']), volA.title);
      check('— 봉사 누가기록 표: 머리에 NEW, NEW 로 고른 활동의 줄마다 NEW, 다른 활동 줄에는 없음, 칸 복사 값에는 안 섞임',
        (await txt(ad, '#stuOut .card.vol .card-h .fresh')) === 'NEW' && vr.length > 0 && vr.every(([mine, f]) => f === (mine ? 'NEW' : '')) && vr.some(([mine]) => mine)
        && !(await ad.$$eval('#stuOut .card.vol td[data-cp]', ts => ts.some(t => t.dataset.cp.includes('NEW')))), { vk, vr });
      if (process.env.SGB_SHOTS){
        await ad.setViewportSize({ width: 1440, height: 1000 });
        await ad.evaluate(() => { const o = document.getElementById('stuOut'), c = document.querySelector('#stuOut .card.vol'); o.scrollTop += c.getBoundingClientRect().top - o.getBoundingClientRect().top - 10; });
        await ad.waitForTimeout(200);
        await markShot(ad, '#stuOut .card.vol', 'm-vol', [['#stuOut .card.vol .card-h .fresh', 1], ['#stuOut .card.vol tbody .c-content .fresh', 2]]);
      }
    } else check('(봉사 누가기록 칩 검사 자료 — 봉사 활동이 있어야)', false);
    check('오류 없음(이번 배포 · 학생 화면)', ad.errors.length === 0, ad.errors);
  }
  await ad.context().close();
  // ── 표시의 모양 — NEW · 빨간 점 · 회색 점 ── 선생님과 표로 정함(2026-12-23, 표는 2-3e). 담임(자기 반)과 그 밖의 선생님을 따로 열어 실제로 눌러 본다.
  // 처음 신고(2026-12-17): 「하나를 누르고 실수로 다른 학생을 누르니까 사라져서 불편」 — 이제 누른 학생은 회색 점으로 남는다. 날짜는 가짜 시계로 넘긴다
  {
    const saved = STORE;
    const S = JSON.parse(JSON.stringify(STORE)), mm = S['saenggibu/meta'];
    const ago = n => new Date(Date.now() - n * 864e5).toISOString();
    // 다른 소식이 섞이지 않게 — 모든 활동을 30일 전에 올린 것으로, 학생 줄의 바뀐 때(u) · 명단의 nw · md 는 지운다
    for (const a of [...mm.activities, ...(mm.schedules || [])]){ a.since = ago(30); a.upd = ago(30); }
    const inAct = {};                                // 활동 id → { 반: Set(번호) }
    for (const k of Object.keys(S)) if (k.startsWith('saenggibuStu/')){
      const [g, c, n] = k.split('/')[1].split('-');
      for (const it of S[k].items || []){ delete it.u; const by = inAct[it.a] = inAct[it.a] || {}; (by[`${g}-${c}`] = by[`${g}-${c}`] || new Set()).add(+n); }
    }
    for (const ck of Object.keys(mm.roster || {})) for (const e of mm.roster[ck]){ delete e.nw; delete e.md; }
    // 한 반에 학생이 셋 든(봉사 아닌) 활동 하나를 배포의 NEW 로. 예시 자료에는 한 반에 둘뿐이라, 편성표에만 있고 자료가 없는
    // 학생에게 같은 활동의 줄을 하나 지어 넣는다(학생 문서 · 명단)
    let pk = null;
    for (const a of mm.activities){
      if (pk || (a.tags || []).includes('누')) continue;
      for (const [ck, ns] of Object.entries(inAct[a.id] || {})){
        if (pk || ns.size < 2) continue;
        const [g, c] = ck.split('-'), src = S[`saenggibuStu/${ck}-${[...ns][0]}`], it = src.items.find(x => x.a === a.id);
        for (const st of S['students/main']?.students || []){
          if (ns.size >= 3) break;
          if (String(st.grade) !== g || String(st.room) !== c || ns.has(+st.num)) continue;
          S[`saenggibuStu/${ck}-${st.num}`] = { ...src, n: +st.num, nm: st.name, items: [{ ...it }] };
          (mm.roster[ck] = mm.roster[ck] || []).push({ n: +st.num, nm: st.name, k: 1 });
          ns.add(+st.num);
        }
        if (ns.size >= 3) pk = { a, ck, ns: [...ns].sort((x, y) => x - y) };
      }
    }
    if (!pk) check('(표시의 모양 검사 자료 — 한 반에 학생이 셋 넘게 든 활동이 있어야)', false, Object.keys(inAct).length);
    else {
      const { a, ck, ns } = pk, [A, B, C] = ns, id = a.id, T0 = Date.now();
      const stu = {};
      for (const [k2, set] of Object.entries(inAct[id])) for (const n of set) stu[`${k2}-${n}`] = 'new';
      check('(준비) 김 선생님이 그 반 담임, 이 선생님은 담임이 아니다', S['acl/gradeRoles']?.homerooms?.[KIM] === ck && !S['acl/gradeRoles']?.homerooms?.[LEE], [S['acl/gradeRoles'], ck]);
      // 배포한 지 days 일 된 상태로 연다. 도구: roster(명단의 표시) · open(학생 열기) · later(시계를 넘겨 다시 열기) …
      const visit = async (email, days) => {
        S['saenggibu/rel'] = { at: new Date(T0 - days * 864e5).toISOString(), new: [id], mod: [], stu, by: ADMIN };
        STORE = S;
        const q = await openAs(email, { home: true });
        await q.waitForSelector('#home');
        // 글자 칩은 글자로, 점은 색으로 읽는다. 점은 실제로 보이는 크기여야 한다
        const read = (sel, key) => q.$$eval(sel, (bs, key) => Object.fromEntries(bs.map(b => { const f = b.querySelector('.fresh');
          return [b.dataset[key], !f ? '' : f.classList.contains('seen') || f.classList.contains('dot')
            ? (f.offsetWidth >= 8 && f.offsetHeight >= 8 ? '' : '안 보임 ') + (f.classList.contains('seen') ? '회색점' : '빨간점') : f.textContent]; })), key);
        const t = { q, read,
          toRoster: async () => {
            if (await q.$('#home')) await q.click('#home [data-go="stu"]');
            await q.click('#views [data-view="stu"]');
            await q.waitForSelector(`#clsPane .cl-item[data-k="${ck}"]`);
            await q.click(`#clsPane .cl-item[data-k="${ck}"]`);
            await q.waitForSelector(`#stus .stu[data-n="${A}"]`);
            await q.waitForTimeout(500);             // 명단 — 학생 문서를 읽은 뒤 다시 그린다
          },
          roster: async () => { await q.waitForTimeout(300); const c = await read('#stus .stu', 'n'); return [c[A], c[B], c[C]].join(); },
          open: async n => { await q.click(`#stus .stu[data-n="${n}"]`);
            await q.waitForFunction(n => document.querySelector('#stus .stu.on')?.dataset.n === String(n) && !!document.querySelector('#stuOut .card'), n, { timeout: 8000 }).catch(() => {}); },
          card: () => txt(q, `#stuOut .card[data-a="${id}"] .card-h .fresh`),
          toActs: async () => { await q.click('#views [data-view="act"]'); await q.waitForSelector('#acts .act'); },
          act: async () => { await q.waitForTimeout(150); return (await read('#acts .act', 'id'))[id]; },
          later: async d => { await q.context().clock.setFixedTime(new Date(T0 + d * 864e5)); await q.reload(); await q.waitForSelector('#home'); } };
        return t;
      };
      {
        // 안내판 — 예전 그대로: 「지난번(어제까지 마지막으로 연 때)」 뒤에 온 것은 NEW, 그날은 다시 열어도 그대로 · 다음 날 빠진다
        const t = await visit(KIM, 10), q = t.q;
        await q.evaluate(([k, v]) => { localStorage.setItem('ynhs-sgb-visit:' + k, v); localStorage.removeItem('ynhs-sgb-visit:' + k + ':prev'); }, [KIM, ago(12)]);
        await q.reload(); await q.waitForSelector('#home');
        const homeNew = async () => !!(await q.$(`#hmActs .hm-item.new[data-act="${id}"] .hm-new`));
        check('안내판 — 지난번(12일 전) 뒤에 배포한 활동은 NEW', await homeNew());
        await q.reload(); await q.waitForSelector('#home');
        check('— 같은 날 다시 열어도 NEW 그대로, 다음 날에는 빠진다', (await homeNew()) && (await t.later(1), !(await homeNew())));
        await q.context().close();
      }
      {
        // ── 담임(자기 반) · 배포 이틀 뒤 ──
        const t = await visit(KIM, 2), q = t.q;
        await t.toRoster();
        check(`담임 · 1주일 안 — 아직 안 연 ${A} · ${B} · ${C}번 모두 NEW`, (await t.roster()) === 'NEW,NEW,NEW', await t.roster());
        await t.open(A);
        check(`— ${A}번을 열면 이름 옆이 회색 점으로, 연 화면에는 어느 활동이 새것인지 NEW 글자(활동 카드 · 참여한 활동)`, (await t.roster()) === '회색점,NEW,NEW' && (await t.card()) === 'NEW'
          && (await txt(q, `#sActs [data-go="${id}"] .fresh`)) === 'NEW', [await t.roster(), await t.card()]);
        check('— 회색 점에는 「열어 본 학생」 이라고 적혀 있다(마우스를 올리면 · 화면 읽어 주는 도구)', await q.$eval(`#stus .stu[data-n="${A}"] .fresh`, f => f.title === '열어 본 학생' && f.getAttribute('aria-label') === '열어 본 학생' && f.getAttribute('role') === 'img'));
        await t.open(B);                              // 실수로 다른 학생을 누름
        check(`— 실수로 ${B}번을 눌러도 누른 흔적이 남는다: ${A} · ${B}번 회색 점, ${C}번은 NEW 그대로`, (await t.roster()) === '회색점,회색점,NEW', await t.roster());
        await t.open(A);
        check(`— ${A}번으로 돌아오면 활동 카드의 NEW 글자도 그대로`, (await t.card()) === 'NEW' && (await t.roster()) === '회색점,회색점,NEW', [await t.roster(), await t.card()]);
        await t.toActs();
        check('— 활동별 목록: 학생 화면만 열어 봤으면 그 활동은 아직 NEW(활동을 연 것이 아니다)', (await t.act()) === 'NEW', await t.act());
        const n0 = Number((await txt(q, '#freshTg')).match(/\d+$/)?.[0]);
        await q.click(`#acts .act[data-id="${id}"]`);
        await q.waitForFunction(id => document.querySelector(`#acts .act[data-id="${id}"] .fresh.seen`), id, { timeout: 5000 }).catch(() => {});
        check('— 활동을 눌러 열면 그 줄이 바로 회색 점으로(목록은 다시 그리지 않는다), 연 화면의 제목에는 NEW 글자', (await t.act()) === '회색점' && (await txt(q, '#actOut .card-h .fresh')) === 'NEW'
          && Number((await txt(q, '#freshTg')).match(/\d+$/)?.[0]) === n0, [await t.act(), await txt(q, '#actOut .card-h'), await txt(q, '#freshTg')]);
        await t.later(1); await t.toRoster();
        check('다음 날에도 회색 점 그대로(1주일이 될 때까지)', (await t.roster()) === '회색점,회색점,NEW', await t.roster());
        await t.later(6); await t.toRoster();
        check(`담임 · 1주일 뒤(8일째) — 열어 본 ${A} · ${B}번은 없어지고, 안 열어 본 ${C}번은 NEW 그대로`, (await t.roster()) === ',,NEW', await t.roster());
        await t.open(A);
        check(`— 없어진 ${A}번을 다시 열어 봐도 되살아나지 않는다(이름 옆 · 활동 카드)`, (await t.roster()) === ',,NEW' && (await t.card()) === '', [await t.roster(), await t.card()]);
        await t.open(C);
        check(`— 1주일이 지난 ${C}번을 열면 그날은 회색 점, 연 화면에는 NEW 글자`, (await t.roster()) === ',,회색점' && (await t.card()) === 'NEW', [await t.roster(), await t.card()]);
        await t.toActs();
        check('— 활동별: 1주일 안에 열어 본 활동은 없어졌다', (await t.act()) === '', await t.act());
        await t.later(7); await t.toRoster();
        check(`— 다음 날에는 ${C}번도 없어진다`, (await t.roster()) === ',,', await t.roster());
        check('오류 없음(담임)', q.errors.length === 0, q.errors);
        await q.context().close();
      }
      {
        // 담임 — 오래 안 본 것은 끝까지 남는다(놓치지 않게)
        const t = await visit(KIM, 30), q = t.q;
        await t.toRoster();
        check('담임 · 30일이 지나도 안 열어 본 학생은 NEW 그대로', (await t.roster()) === 'NEW,NEW,NEW', await t.roster());
        await t.toActs();
        check('— 활동별: 자기 반 학생이 든 활동도 열어 볼 때까지 NEW', (await t.act()) === 'NEW', await t.act());
        // 다른 창(종합검색 안)에서 열어 본 것도 바로 — 두 창이 같은 기억을 쓴다
        await t.toRoster();
        const em = await q.context().newPage();
        await em.goto(ORIGIN + `/test/saenggibu.html?in=1&embed=1&k=${ck}-${B}`);
        await em.waitForSelector('#stuOut .card', { timeout: 8000 }).catch(() => {});
        check('종합검색 안에서도 담임의 규칙 — 30일 된 것도 자기 반 학생이면 NEW 글자', (await txt(em, `#stuOut .card[data-a="${id}"] .card-h .fresh`)) === 'NEW', await txt(em, '#stuOut .card .card-h'));
        await q.waitForFunction(n => document.querySelector(`#stus .stu[data-n="${n}"] .fresh.seen`), B, { timeout: 4000 }).catch(() => {});
        check(`— 종합검색에서 ${B}번을 열어 보면 생기부 탭의 명단도 바로 회색 점`, (await t.roster()) === 'NEW,회색점,NEW', await t.roster());
        await em.close();
        await t.open(A);
        const mem = await q.evaluate(() => JSON.parse(localStorage.getItem('sgbSeen') || '{}'));
        check('— 이 창에서 다른 학생을 열어도 종합검색에서 본 기억을 지우지 않는다', !!mem[`@${ck}-${A}`] && !!mem[`@${ck}-${B}`] && !mem[`@${ck}-${C}`] && (await t.roster()) === '회색점,회색점,NEW',
          [Object.keys(mem).filter(k => k.startsWith('@')), await t.roster()]);
        await q.context().close();
      }
      {
        // ── 담임이 아닌 선생님 · 배포 이틀 뒤 ──
        const t = await visit(LEE, 2), q = t.q;
        await t.toRoster();
        check('그 밖의 선생님 · 1주일 안 — 모두 NEW', (await t.roster()) === 'NEW,NEW,NEW', await t.roster());
        await t.open(A);
        check(`— ${A}번을 열면 회색 점`, (await t.roster()) === '회색점,NEW,NEW' && (await t.card()) === 'NEW', [await t.roster(), await t.card()]);
        await t.later(6); await t.toRoster();
        check(`그 밖 · 1주일 뒤(8일째) — 열어 본 ${A}번은 없음, 안 열어 본 ${B} · ${C}번은 빨간 점(NEW 가 끝없이 남지 않는다)`, (await t.roster()) === ',빨간점,빨간점', await t.roster());
        check('— 빨간 점에는 아직 열어 보지 않은 학생이라고 적혀 있다', (await q.getAttribute(`#stus .stu[data-n="${B}"] .fresh`, 'title') || '').includes('아직 열어 보지 않은 학생'));
        await t.open(B);
        check(`— ${B}번을 열면 바로 없어진다(연 화면에는 어느 활동인지 NEW 글자)`, (await t.roster()) === ',,빨간점' && (await t.card()) === 'NEW', [await t.roster(), await t.card()]);
        await t.toActs();
        check('— 활동별도 같다: 1주일 지난 것은 빨간 점, 눌러 열면 바로 없음', (await t.act()) === '빨간점'
          && (await q.click(`#acts .act[data-id="${id}"]`), await q.waitForFunction(id => !document.querySelector(`#acts .act[data-id="${id}"] .fresh`), id, { timeout: 5000 }).catch(() => {}), (await t.act()) === ''), await t.act());
        await t.later(13); await t.toRoster();
        check(`— 올라온 지 2주가 지나면(15일째) 안 열어 본 ${C}번도 없어진다`, (await t.roster()) === ',,', await t.roster());
        check('오류 없음(담임이 아닌 선생님)', q.errors.length === 0, q.errors);
        await q.context().close();
      }
      if (process.env.DOT_SHOT){
        // 눈 확인용 — 명단과 활동별 목록에 글자 칩 · 빨간 점 · 회색 점이 함께 있는 화면
        for (const dark of [false, true]){
          const t = await visit(KIM, 2), q = t.q;
          await q.setViewportSize({ width: 1280, height: 620 });
          if (dark) await q.evaluate(() => document.documentElement.classList.add('dark'));
          await t.toRoster(); await t.open(A); await q.waitForTimeout(400);
          await q.evaluate(n => { const f = document.querySelector(`#stus .stu[data-n="${n}"] .fresh`); f.className = 'fresh dot'; f.textContent = ''; }, C);   // 한 장에 셋을 — 그 밖의 선생님에게 보이는 모양
          await q.screenshot({ path: `${process.env.DOT_SHOT}-${dark ? 'dark' : 'light'}.png` });
          await q.context().close();
        }
      }
    }
    STORE = saved;
  }
  // 폰 — 간단히: 새 소식 한 줄 + 이어서 보기 자리 + 시작 단추, 가로로 넘치지 않음
  const ph = await openAs(KIM, { home: true, mobile: true, width: 390 });
  await ph.waitForSelector('#home.phone');
  await ph.waitForFunction(() => document.querySelector('#hmStatStu strong')?.textContent !== '…', null, { timeout: 8000 }).catch(() => {});
  const line = await txt(ph, '.hm-hero');
  check('폰 — 새 소식은 요약 숫자만(바뀐 활동 · 우리 반 바뀐 학생 1), 목록 카드는 없음', line.includes('바뀐 활동') && (await txt(ph, '#hmStatStu strong')) === '1'
    && !(await ph.$('#hmActs')) && !(await ph.$('#hmStus')) && !!(await ph.$('#home [data-go="myclass"]')), line);
  check('— 가로로 넘치지 않음', await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await shot(ph, '#home', '7-home-phone');
  const nPh = Number(await txt(ph, '#hmStatAct strong'));
  await ph.click('#hmStatAct');
  await ph.waitForSelector('#acts .act');
  check(`— 폰도 「바뀐 활동 ${nPh}」 → 그 ${nPh}개만`, (await ph.$$('#acts .act')).length === nPh);
  check('— 「바뀐 활동」 을 누르면 활동별(최근 순) 맨 위 활동', (await ph.getAttribute('#views button.on', 'data-view')) === 'act'
    && (await ph.getAttribute('#acts .act.on', 'data-id')) === (await ph.getAttribute('#acts .act', 'data-id')));
  // 폰은 우리 반 칸이 없다 — 읽기 실패 때 「다시 확인」 이 새 소식 숫자 옆에(GPT 2차 검토 2026-12-01)
  await ph.context().addInitScript(() => { window.__FAIL_GET__ = r => String(r).startsWith('saenggibuStu/'); });
  await ph.reload();
  await ph.waitForSelector('#hmRetry', { timeout: 8000 }).catch(() => {});
  check('폰 — 학생 자료를 못 읽으면 숫자 「?」 + 숫자 옆 「다시 확인」', (await txt(ph, '#hmStatStu strong')) === '?' && !!(await ph.$('#hmRetry')), await txt(ph, '.hm-hero'));
  await ph.evaluate(() => { window.__FAIL_GET__ = null; });
  await ph.click('#hmRetry');
  await ph.waitForFunction(() => document.querySelector('#hmStatStu strong')?.textContent === '1', null, { timeout: 8000 }).catch(() => {});
  check('— 누르면 다시 읽어 1명, 「다시 확인」 은 사라진다', (await txt(ph, '#hmStatStu strong')) === '1' && !(await ph.$('#hmRetry')));
  check('오류 없음(안내판 · 폰)', ph.errors.length === 0, ph.errors);
  await ph.context().close();
  if (roles0) STORE['acl/gradeRoles'] = roles0; else delete STORE['acl/gradeRoles'];
}
// 3-3i 관리자 줄 고치기(선생님 2026-11-30) — 확인 필요에서 바로 · 활동별 카드에서 고치기 · 다시 올려도 남고, 부서가 그 줄을 고치면 부서 것 ·
// 지우기·되돌리기. 끝나면 가짜 서버를 처음대로 돌린다(뒤 검사가 보는 자료는 그대로)
{
  const SNAP = structuredClone(STORE);
  const FS = p => p.evaluate(() => window.__FS__);
  const hs = STORE['saenggibu/meta'].activities.find(a => a.sheet === '<자>생활(학생회 임원)');
  const actRowsOf = async (p, id) => { const fs = await FS(p); const a = fs['saenggibu/meta'].activities.find(x => x.id === id);
    return { a, rows: Object.entries(fs).filter(([k]) => k.startsWith(`saenggibuAct/${a.ver ? a.id + '.' + a.ver : a.id}-`)).flatMap(([, d]) => d.rows || []) }; };
  const pk = await openAs(KIM);
  await pk.waitForSelector('#views');
  await pk.click('#views [data-view="act"]'); await pk.waitForSelector('#acts .act');
  await pk.click(`#acts .act[data-id="${hs.id}"]`); await pk.waitForSelector('#actRows .card');
  check('교사에게는 줄 「✏ 고치기」 가 없다(활동별)', !(await pk.$('.row-ed')));
  await pk.context().close();

  const p = await openAs(ADMIN);
  await p.waitForSelector('#views');
  // ⓪ 고치기 모드(선생님 2026-11-30 「실수로 고치지 않게」) — 처음엔 꺼져 있어 단추가 없다
  const mis0 = (STORE['saenggibu/meta'].mismatch || []).filter(m => !m.moved);
  check('(준비) 확인 필요가 있다', mis0.length > 0, mis0.length);
  await p.click('#chkTab'); await p.waitForSelector('table.chk');
  check('관리자도 고치기 모드를 켜기 전엔 고치기 칸이 없다(확인 필요) · 켜는 길 안내', await p.isVisible('#fixModeBtn') && !(await p.$('.chk-fix'))
    && (await txt(p, '#body')).includes('고치기 모드'));
  await p.click('#views [data-view="act"]'); await p.waitForSelector('#acts .act');
  await p.click(`#acts .act[data-id="${hs.id}"]`); await p.waitForSelector('#actRows .card');
  check('— 활동별 카드에도 「✏ 고치기」 없음', !(await p.$('.row-ed')));
  await p.click('#fixModeBtn');
  await p.waitForSelector('#actRows .card .row-ed');
  check('켜면 카드에 「✏ 고치기」, 단추는 「켜짐」', (await txt(p, '#fixModeBtn')).includes('켜짐') && await p.getAttribute('#fixModeBtn', 'aria-pressed') === 'true');
  // ① 확인 필요 — 줄마다 바로 고치기
  await p.click('#chkTab'); await p.waitForSelector('.chk-fix');
  const idx = mis0.findIndex(m => (m.hint || '').split(/,\s*/).some(k => k.split('-')[0] === String(m.g)) || m.expect);
  const m0 = mis0[idx];
  const fixBtn = await p.$(`.chk-fix[data-m="${idx}"] button[data-to]`) || await p.$(`.chk-fix[data-m="${idx}"] button[data-nm]`);
  check('확인 필요 — 관리자에게 줄마다 「옮기기 / 명렬 이름으로 / 활동별에서 보기」', !!fixBtn && !!(await p.$(`.chk-fix[data-m="${idx}"] button[data-go]`)), m0);
  const isTo = !!(await fixBtn.getAttribute('data-to'));
  await fixBtn.click();
  const gone = m => !(window.__FS__['saenggibu/meta'].mismatch || []).some(x => !x.moved && x.a === m.a && x.g === m.g && x.c === m.c && x.n === m.n && x.nm === m.nm);
  await p.waitForFunction(`(${gone.toString()})(${JSON.stringify(m0)})`, null, { timeout: 10000 }).catch(() => {});
  await p.waitForSelector('#chkTab');
  const f1 = await FS(p), a1 = f1['saenggibu/meta'].activities.find(a => a.id === m0.a);
  check('— 누르면 바로 반영: 그 줄이 확인 필요에서 빠지고 고침이 남는다(원래 줄 · srcHash)',
    !(f1['saenggibu/meta'].mismatch || []).some(x => !x.moved && x.a === m0.a && x.g === m0.g && x.c === m0.c && x.n === m0.n && x.nm === m0.nm)
    && a1.rowFix?.length === 1 && a1.rowFix[0].orig.nm === m0.nm && !!a1.srcHash, [isTo, a1?.rowFix, p.errors]);
  const left = (f1['saenggibu/meta'].mismatch || []).filter(m => !m.moved).length;
  check('— 확인 필요 숫자도 줄어든다', left < mis0.length && (left === 0 || (await txt(p, '#chkTab')).includes(String(left))), [left, await txt(p, '#chkTab')]);
  check('— 기록에 「… 줄」 고침', (f1['saenggibu/log'].items[0].fixed || '').includes('줄'), f1['saenggibu/log'].items[0]);
  // ② 활동별 — 카드에서 기재 내용 고치기
  await p.click('#views [data-view="act"]'); await p.waitForSelector('#acts .act');
  await p.click(`#acts .act[data-id="${hs.id}"]`); await p.waitForSelector('#actRows .card .row-ed');
  await p.click('#actRows .card .row-ed');
  check('고치기 칸 — 학년-반-번호 · 이름 · 기재 내용, 명렬 안내', await p.inputValue('#reKey') === '2-1-1' && await p.inputValue('#reNm') === '이보람'
    && (await p.inputValue('#reB')).includes('학생회장') && !!(await txt(p, '#reBook')), [await p.inputValue('#reKey'), await p.inputValue('#reNm')]);
  await p.fill('#reB', '학생회장으로 행사를 이끌고 회의를 진행함.');
  await p.click('#reSave');
  await p.waitForFunction(() => (window.__FS__['saenggibuStu/2-1-1']?.items || []).some(i => i.b === '학생회장으로 행사를 이끌고 회의를 진행함.'), null, { timeout: 10000 }).catch(() => {});
  const r2 = await actRowsOf(p, hs.id);
  check('저장 — 활동 문서 · 학생 문서(2-1-1)에 고친 문안, 고침 기록 하나', r2.rows.length === 1 && r2.rows[0].b === '학생회장으로 행사를 이끌고 회의를 진행함.' && !!r2.rows[0].o
    && r2.a.rowFix?.length === 1 && ((await FS(p))['saenggibuStu/2-1-1']?.items || []).some(i => i.a === hs.id && i.b.includes('회의를 진행함')), [r2, p.errors]);
  await p.waitForSelector('#actRows .card .row-fixed', { timeout: 8000 }).catch(() => {});
  check('— 카드에 「✏ 고침」, 위쪽에 「관리자가 고친 줄 1개」', !!(await p.$('#actRows .card .row-fixed')) && (await txt(p, '#rowFixes')).includes('고친 줄 1개'), await txt(p, '#rowFixes'));
  await p.click('#actRows .card .row-ed');
  check('— 다시 열면 원래 줄 안내', (await txt(p, '.row-edit')).includes('원래 줄: 2-1-1 이보람'), await txt(p, '.row-edit'));
  await p.click('#reCancel');
  await shot(p, '#actOut', '6-row-fix');
  check('오류 없음(줄 고치기)', p.errors.length === 0, p.errors);
  await keep(p);
  await p.context().close();
  // ③ 부서가 같은 파일을 다시 올려도 — 고친 문안이 남고 「그대로」
  {
    const q = await openAs(LEE);
    await upload(q, FILE_K4);
    await q.click('#upGo'); await done(q);
    const r3 = await actRowsOf(q, hs.id);
    check('같은 파일을 다시 올려도 고친 문안이 남는다(바뀜 0)', r3.rows[0]?.b === '학생회장으로 행사를 이끌고 회의를 진행함.' && r3.a.rowFix?.length === 1
      && (await txt(q, '#upPanel')).includes('바뀜 0'), [r3.rows, await txt(q, '#upPanel')]);
    // ④ 부서가 그 줄을 고쳐 올리면 — 부서 것
    await upload(q, FILE_K5);
    await q.click('#upGo'); await done(q);
    const r4 = await actRowsOf(q, hs.id);
    check('부서가 그 줄을 고쳐 올리면 부서 문안(고침은 사라진다)', r4.rows[0]?.b === '부서가 고친 학생회장 문안.' && !r4.a.rowFix && !r4.a.srcHash, r4);
    await keep(q);
    await q.context().close();
  }
  // ⑤ 지우기 · 되돌리기
  {
    const q = await openAs(ADMIN);
    await q.waitForSelector('#views');
    await q.click('#fixModeBtn');
    await q.click('#views [data-view="act"]'); await q.waitForSelector('#acts .act');
    await q.click(`#acts .act[data-id="${hs.id}"]`); await q.waitForSelector('#actRows .card .row-ed');
    await q.click('#actRows .card .row-ed');
    let asked = '';
    q.once('dialog', d => { asked = d.message(); d.accept(); });
    await q.click('#reDel');
    await q.waitForFunction(id => !(window.__FS__['saenggibuStu/2-1-1']?.items || []).some(i => i.a === id), hs.id, { timeout: 10000 }).catch(() => {});
    const r5 = await actRowsOf(q, hs.id);
    check('지우기 — 확인 창, 활동·학생 문서에서 빠지고 「지운 줄」 에 남는다', asked.includes('2-1-1 이보람') && r5.rows.length === 0 && r5.a.count === 0
      && r5.a.rowFix?.[0]?.del === true, [asked, r5]);
    await q.waitForSelector('#rowFixes [data-restore]', { timeout: 8000 }).catch(() => {});
    await q.click('#rowFixes [data-restore]');
    await q.waitForFunction(id => (window.__FS__['saenggibuStu/2-1-1']?.items || []).some(i => i.a === id), hs.id, { timeout: 10000 }).catch(() => {});
    const r6 = await actRowsOf(q, hs.id);
    check('되돌리기 — 원래 줄이 돌아오고 고침 기록은 없다', r6.rows.length === 1 && r6.rows[0].b === '부서가 고친 학생회장 문안.' && !r6.a.rowFix, r6);
    check('오류 없음(지우기·되돌리기)', q.errors.length === 0, q.errors);
    await q.context().close();
  }
  STORE = SNAP;
}
STORE = STORE_B;

// 3-4 학생 계정·로그인 전
{
  const p = await openAs('1030101@yeungnam.hs.kr');
  await p.waitForSelector('#gate', { state: 'visible' });
  check('학생 계정은 막고 까닭을 말한다', (await p.textContent('#gateErr')).includes('교사 계정이 아닙니다'));
  await p.context().close();
  const q = await openAs('');
  await q.waitForSelector('#gate', { state: 'visible' });
  check('로그인 전에는 로그인 화면', await q.isVisible('#loginBtn'));
  await q.context().close();
}
// 3-4a 한 학생만 보기 — 종합검색 「생기부 보조자료」 탭이 띄우는 모양
{
  const ctx = await b.newContext({ viewport: { width: 900, height: 700 } });
  await ctx.route(ORIGIN + '/test/saenggibu.html*', r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HTML }));
  await ctx.route('https://www.gstatic.com/firebasejs/**', r =>
    r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB[r.request().url().split('/').pop()] || '' }));
  await ctx.route('https://teacher-api.pkh910518.workers.dev/**', r => r.fulfill({ status: 404, body: '' }));
  await ctx.route('https://fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await ctx.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await ctx.route('https://fonts.gstatic.com/**', r => r.abort());
  await ctx.addInitScript(([e, store]) => {
    window.__TEST_EMAIL__ = e; window.__FS__ = store; window.__h = []; window.__acts = []; window.__goAt = [];
    window.addEventListener('message', ev => { if (ev.data?.type === 'sgb-height') window.__h.push(ev.data.h); if (ev.data?.type === 'sgb-acts') window.__acts.push(ev.data);
      if (ev.data?.type === 'sgb-go-at') window.__goAt.push(ev.data.y); });
  }, [KIM, STORE]);
  const p = await ctx.newPage();
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto(ORIGIN + '/test/saenggibu.html?in=1&embed=1&k=1-1-1');
  await p.waitForSelector('#stuOut .card');
  check('한 학생만 보기 — 위쪽 줄·이동 줄·이름·사진은 숨기고 그 학생 카드만', !(await p.isVisible('.top')) && !(await p.isVisible('.s-name'))
    && !(await p.isVisible('#mNav')) && (await p.textContent('#stuOut')).includes('진로탐색 로봇공학 캠프'));
  check('한 학생만 보기 — 높이를 앱에 알린다', await p.evaluate(() => window.__h.length > 0 && window.__h.at(-1) > 100));
  // 종합검색 위쪽 줄 — 이 창은 스크롤이 없어 바깥 앱이 줄을 붙인다. 활동 목록을 알려 주고, 칩을 누르면 그 카드 위치를 알려 준다
  const sa = await p.evaluate(() => window.__acts.at(-1));
  check('한 학생만 보기 — 종합검색 위쪽 줄에 쓸 활동 목록을 알린다(학생 1-1-1, 활동 3)', sa?.k === '1-1-1' && sa.acts.length === 3 && sa.acts[0].title === '진로탐색 로봇공학 캠프'
    && sa.acts.every(x => x.id && 'tag' in x && x.n >= 1), sa);
  await p.evaluate(id => window.postMessage({ type: 'sgb-go', id }, location.origin), sa.acts[1].id);
  await p.waitForFunction(() => window.__goAt.length === 1);
  check('— 칩을 누르면(sgb-go) 그 카드가 창 어디에 있는지 알린다(sgb-go-at)·카드 강조', await p.evaluate(id => { const c = [...document.querySelectorAll('#stuOut .card[data-a]')].find(x => x.dataset.a === id);
    return Math.abs(window.__goAt[0] - (c.getBoundingClientRect().top + scrollY)) <= 1 && c.classList.contains('hit'); }, sa.acts[1].id));
  await p.goto(ORIGIN + '/test/saenggibu.html?in=1&embed=1&k=1-1-3');
  await p.waitForSelector('#stuOut .empty');
  check('한 학생만 보기 — 자료 없는 학생은 그렇다고', (await p.textContent('#stuOut')).includes('생기부 보조자료가 없습니다'));
  check('오류 없음(한 학생만 보기)', errors.length === 0, errors);
  await ctx.close();
}

// 3-4b 학적 변동 — 떠난 학생 목록(students/changed)이 있을 때
{
  const saved = STORE;
  STORE = { 'students/main': { students: ROSTER2 }, 'students/changed': { students: GONE } };
  const p = await openAs(ADMIN);
  await p.waitForSelector('#upBtn');
  await p.setInputFiles('#upFile', FILE1);
  await p.waitForSelector('#upGo');
  check('미리보기 — 확인 필요 1건, 학적 변동 기록은 따로(확인할 필요 없음)', (await p.textContent('#upMis')).includes('확인 1건')
    && (await p.textContent('#upMoved')).includes('학적 변동'));
  await p.click('#upGo');
  await p.waitForFunction(() => document.getElementById('upPanel').textContent.includes('올렸습니다'));
  check('「⚠ 확인 필요」 는 학적 변동을 빼고 1', (await p.textContent('#chkTab')).includes('1'));
  await p.click('#chkTab');
  await p.waitForSelector('table.chk');
  check('확인 필요 화면 아래에 학적 변동 학생(학번·이름·구분·날짜)을 회색으로', (await p.textContent('.moved-list')).includes('2-1-1 이보람 · 전출 2026.05.10.')
    && (await p.$$('table.chk tbody tr')).length === 1);
  await p.click('#views button[data-view="stu"]');
  await p.waitForSelector('#stus .stu');
  await p.click('.cls-pc .cl-grade[data-g="2"]').catch(() => {});
  await p.click('.cls-pc .cl-item[data-k="2-1"]');
  await p.waitForFunction(() => document.querySelector('.roster-head').textContent.includes('2학년 1반'));
  check('명단에 「전출」 꼬리표', (await p.textContent('#stus .stu.gone')).includes('전출'));
  check('오류 없음(학적 변동)', p.errors.length === 0, p.errors);
  await p.context().close();
  STORE = saved;
}
// 3-4c 올린 뒤에 떠난 학생 — 올릴 때는 편성표에 있었다(meta.mismatch 에 학적 변동이 없다). 그 뒤 편성표에서 빠지고 떠난 학생 목록에 들면
// 명단 · 활동별 카드에 꼬리표(선생님 2026-12-03 「왜 자퇴 칩이 안 뜨지」 — 같은 학년 다른 반에 이름이 같은 학생도 있었다)
{
  const saved = STORE;
  STORE = { 'students/main': { students: ROSTER } };
  const p = await openAs(ADMIN);
  await p.waitForSelector('#upBtn');
  await p.setInputFiles('#upFile', FILE1);
  await p.waitForSelector('#upGo');
  await p.click('#upGo');
  await p.waitForFunction(() => document.getElementById('upPanel').textContent.includes('올렸습니다'));
  await keep(p);
  await p.context().close();
  check('— (준비) 올릴 때는 학적 변동이 없다', !(STORE['saenggibu/meta'].mismatch || []).some(m => m.moved));
  STORE['students/main'] = { students: [...ROSTER2, { grade: 2, room: 9, num: 3, name: '이보람' }] };
  STORE['students/changed'] = { students: [{ ...GONE[0], kind: '자퇴', date: '2026.11.27.' }] };
  const q = await openAs(KIM);
  await q.waitForSelector('#stus .stu');
  await q.click('.cls-pc .cl-grade[data-g="2"]').catch(() => {});
  await q.click('.cls-pc .cl-item[data-k="2-1"]');
  await q.waitForFunction(() => document.querySelector('.roster-head').textContent.includes('2학년 1반'));
  check('올린 뒤에 떠난 학생 — 명단에 「자퇴」 꼬리표(지금 명렬로)', (await q.textContent('#stus .stu.gone').catch(() => '')).includes('자퇴'));
  check('오류 없음(올린 뒤에 떠난 학생)', q.errors.length === 0, q.errors);
  await q.context().close();
  STORE = saved;
}

// 3-5 서식 도구를 못 받았을 때 — 올리기는 되고, 받을 때 단순한 틀
{
  STORE = {};
  const p = await openAs(ADMIN, { blockExcel: true });
  await p.waitForSelector('#upBtn');
  await p.setInputFiles('#upFile', FILE1);
  await p.waitForSelector('#upGo');
  check('서식을 못 읽으면 그렇다고 알리고', (await p.textContent('#upPanel')).includes('서식을 못 읽었습니다'));
  await p.click('#upGo');
  await p.waitForFunction(() => document.getElementById('upPanel').textContent.includes('올렸습니다'));
  check('자료는 올라간다(양식 문서만 없다)', await p.evaluate(() => Object.keys(window.__FS__).some(k => k.startsWith('saenggibuStu/'))
    && !Object.keys(window.__FS__).some(k => k.startsWith('saenggibu/fmt-'))));
  await keep(p);
  await p.context().close();
  const q = await openAs(ADMIN);
  await q.waitForSelector('#dlBtn');
  const [dl] = await Promise.all([q.waitForEvent('download'), q.click('#dlBtn')]);
  const out = new ExcelJS.Workbook();
  await out.xlsx.readFile(await dl.path());
  const rw = out.getWorksheet(robot.sheet);
  let hdr = 0; rw.eachRow((r, i) => { if (!hdr && r.getCell(1).value === '학년') hdr = i; });
  check('양식이 없으면 단순한 틀 — 안내 줄 + 파란 머리줄 + 돋움 10', hdr > 0 && rw.getRow(hdr).getCell(1).fill?.fgColor?.argb === BLUE
    && rw.getRow(hdr + 1).getCell(4).value === '김가람' && rw.getRow(hdr + 1).getCell(4).font?.name === '돋움', hdr);
  check('오류 없음(서식 없이)', q.errors.length === 0, q.errors);
  await q.context().close();
}

// 3-6 생기부 작성 — 학생별에서 「✏️ 작성」 으로 오른쪽에 띄워 보조자료 옆에서 쓴다(엑셀 「학생 생활기록부 입력」 도구를 웹으로,
// 선생님 요청 2026-10-28). 담임은 자기 반만, 관리자는 모든 반. 카드의 「→ 자율」 로 붙이고, 쓰는 대로 저장 · 나이스 바이트 ·
// 빼 둔 내용 · 메모 · 되돌리기 · 행특 가리기(화면·인쇄) · 이 학생/반 전체 인쇄
{
  const CHOI = 'choi@yeungnam.hs.kr';
  // 담임 명단 — 김 선생님 1학년 1반, 이 선생님 3학년 2반(원본 표기 '3-02')
  STORE = { 'students/main': { students: [...ROSTER, { grade: 1, room: 1, num: 3, name: '정하늘' }] },
    'acl/gradeRoles': { managers: [], homerooms: { [KIM]: '1-1', [LEE]: '3-02' } } };
  {
    const p = await openAs(ADMIN);
    await p.waitForSelector('#upBtn');
    await p.setInputFiles('#upFile', FILE1);
    await p.waitForSelector('#upGo');
    await p.click('#upGo');
    await p.waitForFunction(() => document.getElementById('upPanel').textContent.includes('올렸습니다'));
    await keep(p);
    await p.context().close();
    // 행특 보조자료(정하늘) — 행특을 가리면 보조자료에서도 빠져야 한다
    const fH = await oneSheet('draft-haeng.xlsx', [['<행>담임(행특 예시)', [...readHead('행특 예시 문구', '담임'), [1, 1, 3, '정하늘', '친구를 배려하는 예시 문안.']]]]);
    const p2 = await openAs(ADMIN);
    await p2.waitForSelector('#upBtn');
    await p2.setInputFiles('#upFile', fH);
    await p2.waitForSelector('#upGo');
    await p2.click('#upGo');
    await p2.waitForFunction(() => document.getElementById('upPanel').textContent.includes('올렸습니다'));
    await keep(p2);
    await p2.context().close();
  }
  const draftReads = pg => pg.evaluate(() => (window.__OPS__.r || []).filter(r => r.startsWith('saenggibuDraft')));
  // 담임이 아닌 교사 — 「✏️ 작성」 이 없고, 작성 문서를 읽지도 않는다
  {
    const p = await openAs(CHOI);
    await p.waitForSelector('#stus .stu');
    await p.click('#stus .stu[data-n="1"]');
    await p.waitForSelector('#stuOut .card');
    check('담임이 아닌 교사 — 「✏️ 작성」 단추가 없다', !(await p.$('#drOpenBtn')) && !(await p.isVisible('#drPane')));
    check('— 작성 문서를 읽지 않는다', (await draftReads(p)).length === 0, await draftReads(p));
    check('— 「📘 우리 반 생기부」 탭도 없다', !(await p.isVisible('#clsTab')));
    check('— 「↗ 새 창」 도 없다(새 창은 작성하는 창 — 그 반 담임만, 선생님 확인 2026-10-28)', !(await p.$('#soloBtn')));
    await p.context().close();
  }
  // 김 선생님(1학년 1반 담임) — FHD
  const p = await openAs(KIM, { width: 1700 });
  await p.waitForSelector('#stus .stu');
  check('담임 — 처음 열면 자기 반(1학년 1반), 반 목록에 ✏️', (await p.textContent('.roster-head')).includes('1학년 1반')
    && (await p.textContent('.cls-pc .cl-item[data-k="1-1"]')).includes('✏️'));
  await p.click('#stus .stu[data-n="1"]');
  await p.waitForSelector('#drOpenBtn');
  check('학생을 열면 「✏️ 작성」 단추 — 작성 칸은 처음엔 닫혀 있고 「→ 자율」 도 안 보인다', !(await p.isVisible('#drPane'))
    && !(await p.isVisible('#stuOut .to-btns')) && (await p.$$('#stuOut .to-btns')).length >= 1);
  check('— 열기 전에는 작성 문서를 읽지 않는다', (await draftReads(p)).length === 0);
  await p.click('#drOpenBtn');
  await p.waitForSelector('#drT-ja', { state: 'visible' });
  check('「✏️ 작성」 — 오른쪽에 작성 칸(이름·학번·1 / 3), 단추는 눌린 모양', (await p.textContent('#drPane .drp-who')).includes('김가람 · 10101')
    && (await p.textContent('#drPane .drp-pos')).trim() === '1 / 3' && await p.$eval('#drOpenBtn', b => b.classList.contains('pri') && b.getAttribute('aria-pressed') === 'true'));
  const side = await p.evaluate(() => { const s = document.querySelector('#stuOut .sheet').getBoundingClientRect(), d = document.getElementById('drPane').getBoundingClientRect();
    return { sheetRight: Math.round(s.right), paneLeft: Math.round(d.left), lists: !!document.querySelector('.p-roster').offsetParent }; });
  check('— 보조자료 옆에 나란히(겹치지 않음), 넓은 화면은 명단도 그대로', side.paneLeft >= side.sheetRight && side.lists, side);
  // 반반 — 보조자료 칸과 작성 칸이 거의 같은 넓이(선생님 요청 2026-10-28). 「참여한 활동」 은 오른쪽에서 사진 옆 이름 아래로
  const half = await p.evaluate(() => { const d = document.getElementById('stuOut').getBoundingClientRect(), w = document.getElementById('drPane').getBoundingClientRect();
    const a = document.getElementById('sActs').getBoundingClientRect(), nm = document.querySelector('#stuOut .s-name').getBoundingClientRect(), sh = document.querySelector('#stuOut .sheet').getBoundingClientRect();
    return { detail: Math.round(d.width), pane: Math.round(w.width), actsTop: Math.round(a.top), nameBottom: Math.round(nm.bottom), actsRight: Math.round(a.right), sheetRight: Math.round(sh.right), actsLeft: Math.round(a.left), nameLeft: Math.round(nm.left) }; });
  check('— 반반: 보조자료 칸과 작성 칸이 거의 같은 넓이', Math.abs(half.detail - half.pane) <= 4 && half.pane >= 600, half);
  check('— 「참여한 활동」 은 사진 옆 이름 아래로(보조자료 칸 안)', half.actsTop >= half.nameBottom && half.actsRight <= half.sheetRight + 1 && half.actsLeft >= half.nameLeft - 12, half);
  check('— 작성 칸을 띄우면 보조자료 카드에 「→ 자율」「→ 진로」(로봇: 자율·진로 둘 중)', (await p.$$eval('#stuOut .card:has-text("진로탐색 로봇공학 캠프") .to-btns button', bs => bs.map(b => b.textContent.trim()))).join() === '→ 자율,→ 진로');
  const reads1 = await draftReads(p);
  check('— 자기 반 작성 문서만 읽는다', reads1.length >= 1 && reads1.every(r => /^saenggibuDraft(Hist)?\/1-1-\d+$/.test(r)), reads1);
  // 쓰는 대로 저장 + 바이트
  const JA = '학급 회의에서 의견을 조율함.';
  const jaB = [...JA].reduce((n, ch) => n + (ch.charCodeAt(0) < 128 ? 1 : 3), 0);
  await p.fill('#drT-ja', JA);
  check(`바이트가 바로 — 「${jaB} / 1,500바이트」, 막대도`, (await p.textContent('#drB-ja')).trim() === `${jaB} / 1,500바이트`
    && await p.$eval('#drM-ja i', i => parseFloat(i.style.width) > 0), await p.textContent('#drB-ja'));
  await p.waitForFunction(t => window.__FS__['saenggibuDraft/1-1-1']?.ja === t, JA);
  const doc1 = await p.evaluate(() => window.__FS__['saenggibuDraft/1-1-1']);
  check('손을 멈추면 저장 — 쓴 사람·시각·이름까지', doc1.by === KIM && !!doc1.upd && doc1.nm === '김가람', doc1);
  check('— 「저장됨」 표시', (await p.textContent('#drSaved')).includes('저장됨'));
  // 한도 넘음(개세특 510자 = 1,530바이트)
  await p.fill('#drT-gae', '가'.repeat(510));
  check('한도를 넘으면 빨갛게 「1,530 / 1,500 · 30 넘음」, 막대도 빨강', (await p.textContent('#drB-gae')).trim() === '1,530 / 1,500 · 30 넘음'
    && await p.$eval('#drB-gae', e => e.classList.contains('over')) && await p.$eval('#drT-gae', e => e.classList.contains('over')) && await p.$eval('#drM-gae', e => e.classList.contains('over')));
  // 보조자료에서 붙이기
  const ROBOT = '로봇 코딩 캠프에 참여하여 센서 제어를 익힘.';
  await p.click('#stuOut .card:has-text("진로탐색 로봇공학 캠프") [data-to="jin"]');
  check('「→ 진로」 — 작성 칸의 진로에 그 문안이 붙는다', (await p.inputValue('#drT-jin')) === ROBOT);
  await p.waitForFunction(t => window.__FS__['saenggibuDraft/1-1-1']?.jin === t, ROBOT);
  // 진로에 이미 들어간 기록을 자율에도 — 한 기록은 한 영역에만(2026-10-29): 한 번은 알리고, 한 번 더 누르면 붙인다
  await p.click('#stuOut .card:has-text("진로탐색 로봇공학 캠프") [data-to="ja"]');
  check('— 진로에 이미 들어간 기록을 「→ 자율」: 「이미 진로에 들어간 기록입니다 …」 만, 붙이지 않는다', (await p.inputValue('#drT-ja')) === JA
    && (await p.textContent('#toast')).startsWith('이미 진로에 들어간 기록입니다 — 한 기록은 한 영역에만 씁니다'), await p.textContent('#toast'));
  await p.click('#stuOut .card:has-text("진로탐색 로봇공학 캠프") [data-to="ja"]');
  check('— 한 번 더 누르면 쓴 글 뒤에 한 칸 띄우고 붙는다', (await p.inputValue('#drT-ja')) === `${JA} ${ROBOT}`);
  // 빼 둔 내용·메모 — 저장되지만 바이트에는 안 든다
  const beforeB = await p.textContent('#drB-ja');
  check('빼 둔 내용 칸은 글이 없으면 접혀 있다', !(await p.isVisible('#drHT-ja')) && !(await p.isVisible('#drHT-jin')));
  await p.click('[data-holdt="ja"]');
  check('— 「빼 둔 내용」 을 누르면 펼쳐진다', await p.isVisible('#drHT-ja'));
  await p.fill('#drHT-ja', '빼 둔 문장 하나.');
  check('빼 둔 내용은 바이트에 안 든다', (await p.textContent('#drB-ja')) === beforeB && (await p.textContent('[data-holdt="ja"]')).includes('10자'));   // 「빼 둔 문장 하나.」 = 띄어쓰기 포함 10자
  await p.fill('#drMemo', '진로 희망 다시 확인');
  await p.waitForFunction(() => window.__FS__['saenggibuDraft/1-1-1']?.hold?.ja === '빼 둔 문장 하나.' && window.__FS__['saenggibuDraft/1-1-1']?.memo === '진로 희망 다시 확인');
  check('빼 둔 내용·메모가 저장된다(고친 칸만 합쳐 써서 자율 글은 그대로)', await p.evaluate(t => window.__FS__['saenggibuDraft/1-1-1'].ja === t, `${JA} ${ROBOT}`));
  // 되돌리기 — 크게 지우면 그 전 글이 기록에 남고, 눌러서 되살린다
  const full = await p.inputValue('#drT-ja');
  await p.fill('#drT-ja', '짧게.');
  await p.waitForFunction(() => window.__FS__['saenggibuDraft/1-1-1']?.ja === '짧게.');
  const hist1 = await p.evaluate(() => (window.__FS__['saenggibuDraftHist/1-1-1']?.ja || []).map(x => x.t));
  check('30자 넘게 지우면 그 전 글을 되돌리기 기록에', hist1[0] === full, hist1);
  await p.click('[data-hist="ja"]');
  await p.waitForSelector('#drH-ja button[data-i]');
  const hlist = await p.$$eval('#drH-ja button[data-i]', bs => bs.map(b => b.textContent.replace(/\s+/g, ' ')));
  check('「되돌리기」 — 기록 목록(시각·바이트·앞부분)', hlist.length >= 1 && hlist[0].includes('바이트') && hlist[0].includes('학급 회의에서'), hlist);
  await p.click('#drH-ja button[data-i="0"]');
  await p.waitForFunction(t => window.__FS__['saenggibuDraft/1-1-1']?.ja === t, full);
  check('누르면 그 판으로 되돌아오고 저장된다', (await p.inputValue('#drT-ja')) === full && !(await p.isVisible('#drH-ja')));
  check('— 되돌리기 전 글(짧게.)도 기록에 남아 다시 되돌릴 수 있다', await p.evaluate(() => (window.__FS__['saenggibuDraftHist/1-1-1']?.ja || []).some(x => x.t === '짧게.')));
  // 맞춤법 — 「🔤 맞춤법」 이면 선생님 브라우저가 부산대 검사기(이전 버전) 팝업에 그 칸 글을 바로 보내 결과가 뜬다(나라인포테크: 이전 버전은
  // 대량 수집·학습이 아니고 글자 수 한도 안이면 써도 된다 — 2026-10-28 선생님이 받은 답변). 결과의 「결과 복사하기」 → 작성 칸의 「📋 복사한 글 반영」.
  // 보내는 건 팝업 창의 화면 이동뿐 — 앱 화면이 검사기와 몰래 주고받지 않는다(검사기는 사람 확인 뒤에 있고, 결과는 클립보드로만)
  await p.evaluate(() => { const o = window.open; window.__wo = []; window.open = function (...a){ window.__wo.push(a); return o.apply(this, a); }; });
  const spellReq = [];
  p.context().on('request', r => { if (!r.url().includes('nara-speller')) return; const f = r.method() === 'POST' ? new URLSearchParams(r.postData() || '') : null;
    spellReq.push({ m: r.method(), u: r.url(), nav: r.isNavigationRequest(), app: r.frame().page() === p, text1: f?.get('text1') ?? null, weak: f?.get('bWeakOpt') ?? null }); });
  const [spop] = await Promise.all([p.context().waitForEvent('page'), p.click('[data-spell="ja"]')]);
  await spop.waitForURL('https://nara-speller.co.kr/old_speller/results');
  await spop.waitForSelector('#btnOrgCopy');
  const wo = await p.evaluate(() => window.__wo.at(-1));
  const post = spellReq.find(x => x.m === 'POST');
  check('「🔤 맞춤법」 — 검사기 팝업 창(이름 sgbSpeller)에 그 칸 글을 바로 보내 결과 화면이 뜬다(이전 버전 · 순화어 교정 켬)', wo[1] === 'sgbSpeller' && /popup=yes/.test(wo[2])
    && post?.u === 'https://nara-speller.co.kr/old_speller/results' && post.text1 === full && post.weak === 'true' && (await spop.textContent('#tdCorrection1stBox')) === full, { wo, post });
  check('— 보내는 건 팝업의 화면 이동뿐(앱 화면이 검사기와 몰래 주고받지 않는다)', spellReq.length >= 1 && spellReq.every(x => x.nav && !x.app), spellReq);
  check('— 작성 칸에 안내(「결과 복사하기」 누르고 돌아오면 반영), 결과가 안 뜰 때를 위해 글도 복사해 둔다', (await p.textContent('#drSG-ja')).includes('결과 복사하기')
    && (await p.evaluate(() => window.__copied)) === full && await p.isVisible('[data-spell-clip="ja"]'));
  // 「결과 복사하기」 를 누르고 앱 창으로 돌아오면(창을 누르면) — 클립보드를 읽어 바로 반영, 팝업은 닫힌다(선생님 요청: 복사하면 꺼지고 반영 누를 필요 없게)
  await p.evaluate(t => { navigator.clipboard.readText = async () => t; }, full);       // 아직 복사 전(앱이 복사해 둔 원래 글 그대로)
  await p.click('#drPane .drp-who');
  await p.waitForTimeout(300);
  check('— 아직 「결과 복사하기」 전이면 돌아와도 그대로(팝업도 그대로)', (await p.inputValue('#drT-ja')) === full && !spop.isClosed() && await p.isVisible('#drSG-ja'));
  const FIXED = full.replace('로봇 코딩', '로봇코딩').replace('익힘.', '익혔음.');
  await p.evaluate(t => { navigator.clipboard.readText = async () => t; }, FIXED + '\n');   // 선생님이 결과 화면의 「결과 복사하기」 를 눌렀다
  await p.click('#drPane .drp-who');
  await p.waitForFunction(t => window.__FS__['saenggibuDraft/1-1-1']?.ja === t, FIXED);
  await p.waitForTimeout(100);
  const sv = await p.evaluate(() => ({ sum: document.getElementById('drSS-ja').textContent, dels: [...document.querySelectorAll('#drSD-ja del')].map(d => d.textContent),
    ins: [...document.querySelectorAll('#drSD-ja ins')].map(d => d.textContent), paste: !document.getElementById('drSI-ja').hidden, steps: !document.getElementById('drSG-ja').hidden,
    undo: !!document.querySelector('[data-spell-undo="ja"]'), toast: document.getElementById('toast').textContent }));
  const fb = s => [...s].reduce((n, ch) => n + (ch.charCodeAt(0) < 128 ? 1 : 3), 0);
  check('「결과 복사하기」 → 앱 창으로 돌아오면 바로 반영·저장, 검사기 팝업은 닫히고 「반영되었습니다」', (await p.inputValue('#drT-ja')) === FIXED && spop.isClosed() && sv.toast.startsWith('반영되었습니다'), sv);
  check('— 바뀐 곳 2군데(붙임 ⌒ · 빨강 → 초록)와 바이트 변화, 「되돌리기」', sv.sum.startsWith('✅ 반영했습니다 · 바뀐 곳 2군데') && sv.sum.includes(`${fb(full).toLocaleString()} → ${fb(FIXED).toLocaleString()}바이트`)
    && sv.dels.join('|') === '⌒|힘' && sv.ins.join('|') === '혔음' && !sv.paste && !sv.steps && sv.undo, sv);
  if (process.env.SGB_SHOTS) await shot(p, '#drPane .drp-area[data-k="ja"]', '16-spell');
  check('— 고치기 전 글은 되돌리기 기록에', await p.evaluate(t => (window.__FS__['saenggibuDraftHist/1-1-1']?.ja || [])[0]?.t === t, full));
  await p.click('[data-spell-undo="ja"]');
  await p.waitForFunction(t => window.__FS__['saenggibuDraft/1-1-1']?.ja === t, full);
  check('「되돌리기」 — 고치기 전 글로 돌아온다', (await p.inputValue('#drT-ja')) === full && !(await p.isVisible('#drS-ja')));
  const nOpen = await p.evaluate(() => window.__wo.length);
  await p.click('[data-spell="haeng"]');
  check('— 빈 칸은 검사기에 보내지 않는다', (await p.evaluate(() => window.__wo.length)) === nOpen && !(await p.isVisible('#drS-haeng')));
  // 다른 칸 — 새 팝업에 그 글을 보낸다. 엉뚱한 글을 복사해 왔으면 돌아와도 반영하지 않고 확인을 받는다(창으로 돌아옴 = focus)
  const [spop2] = await Promise.all([p.context().waitForEvent('page'), p.click('[data-spell="jin"]')]);
  await spop2.waitForSelector('#btnOrgCopy');
  check('— 다른 칸도 검사기 팝업에(진로 글이 검사기로)', (await spop2.textContent('#tdCorrection1stBox')) === ROBOT && spellReq.filter(x => x.m === 'POST').at(-1)?.text1 === ROBOT);
  await p.evaluate(() => { navigator.clipboard.readText = async () => '전혀 다른 글을 잘못 복사해 왔다.'; });
  await p.bringToFront();
  await p.evaluate(() => window.dispatchEvent(new Event('focus')));
  await p.waitForSelector('[data-spell-apply="jin"]');
  check('— 엉뚱한 글이면 돌아와도 반영하지 않고 「다른 글 같습니다」(확인 후 「반영」), 팝업도 그대로', (await p.inputValue('#drT-jin')) === ROBOT
    && (await p.textContent('#drSS-jin')).includes('다른 글 같습니다') && !(await p.$eval('[data-spell-apply="jin"]', b => b.disabled)) && !spop2.isClosed());
  await p.click('[data-spell-close="jin"]');
  // 클립보드를 못 읽으면(허용 안 함) — 「📋 복사한 글 반영」 → 붙여 넣는 칸으로
  await p.click('[data-spell="jin"]');
  await p.waitForSelector('[data-spell-clip="jin"]');
  await p.evaluate(() => { navigator.clipboard.readText = async () => { throw new Error('denied'); }; });
  await p.click('[data-spell-clip="jin"]');
  await p.waitForSelector('#drSI-jin:not([hidden])');
  check('— 클립보드를 못 읽으면 「📋 복사한 글 반영」 이 붙여 넣는 칸으로 안내', await p.isVisible('#drSI-jin') && (await p.textContent('#toast')).includes('붙여 넣어'));
  await p.fill('#drSI-jin', ROBOT.replace('익힘.', '익혔음.'));
  await p.click('[data-spell-apply="jin"]');
  await p.waitForFunction(t => window.__FS__['saenggibuDraft/1-1-1']?.jin === t, ROBOT.replace('익힘.', '익혔음.'));
  check('— 붙여 넣고 「반영」 해도 된다', (await p.inputValue('#drT-jin')) === ROBOT.replace('익힘.', '익혔음.'));
  if (!spop2.isClosed()) await spop2.close();
  // 우리 반 생기부 — 반 전체를 한 페이지에(선생님 요청 2026-10-28: 모달 말고 페이지로, 담임에게만 단추).
  // 한눈에(학생 × 영역 바이트) · 영역 탭(자율 전체 …) · 영역 인쇄 · 학생마다 인쇄 · 엑셀로 저장. 작성 칸의 「📘 반 전체」 로도 간다
  check('담임 — 위쪽 화면 탭에 「📘 우리 반 생기부」', await p.isVisible('#clsTab') && (await p.textContent('#clsTab')).trim() === '📘 우리 반 생기부');
  await p.click('#drClassBtn');
  await p.waitForSelector('#clsPage .cls-all tbody tr');
  const cv = await p.evaluate(() => ({ on: document.querySelector('#views button.on')?.dataset.view, ttl: document.querySelector('.cls-ttl b')?.textContent,
    tab: document.querySelector('#clsTabs button.on')?.dataset.t, heads: [...document.querySelectorAll('.cls-all thead th')].map(th => th.textContent.trim()),
    rows: [...document.querySelectorAll('.cls-all tbody tr')].map(tr => [...tr.cells].map(td => td.textContent.trim())),
    bx: [...document.querySelectorAll('.cls-all tbody tr:first-child td.bx')].map(td => td.className),
    foot: document.querySelector('.cls-all tfoot')?.textContent.replace(/\s+/g, ' '), pick: !!document.getElementById('clsG') }));
  check('「📘 반 전체」 — 페이지로 넘어간다(탭이 눌린 모양), 「1학년 1반 생기부」, 담임은 반 고르는 칸이 없다', cv.on === 'cls' && cv.ttl === '1학년 1반 생기부' && !cv.pick, cv);
  check('— 한눈에: 학생마다 영역별 바이트(김가람 개세특 1,530 은 빨강), 쓰지 않은 칸은 「—」', cv.tab === 'all' && cv.heads.slice(0, 6).join() === '번호,이름,자율,진로,개세특,행특'
    && cv.rows.length === 3 && cv.rows[0][1] === '김가람' && cv.rows[0][4] === '1,530' && cv.bx[2].includes('over') && cv.bx[3].includes('none') && cv.rows[1][2] === '—', cv);
  check('— 맨 아래 「쓴 학생」 영역마다(1 / 3 · 넘음 1)', cv.foot.includes('쓴 학생') && cv.foot.includes('1 / 3') && cv.foot.includes('넘음 1'), cv.foot);
  await p.click('#clsTabs [data-t="ja"]');
  await p.waitForSelector('#clsPage .cls-area tbody tr');
  const ca = await p.evaluate(() => ({ sum: document.querySelector('.cls-sum').textContent, rows: [...document.querySelectorAll('.cls-area tbody tr')].map(tr => [...tr.cells].map(td => td.textContent.trim())) }));
  check('자율 탭 — 반 전체 글(번호·이름·글·바이트), 쓴 학생 1 / 3명', ca.rows.length === 3 && ca.rows[0][1] === '김가람' && ca.rows[0][2].startsWith('학급 회의에서')
    && ca.rows[1][2] === '아직 쓰지 않았습니다' && ca.sum.includes('쓴 학생 1 / 3명'), ca);
  await p.click('#clsTabs [data-t="gae"]');
  await p.waitForFunction(() => document.querySelector('#clsTabs button.on')?.dataset.t === 'gae');
  check('— 개세특: 한도를 넘은 학생은 빨갛게, 「한도 넘음 1명」', await p.$eval('.cls-area tbody tr', tr => tr.classList.contains('over')) && (await p.textContent('.cls-sum')).includes('한도 넘음 1명'));
  await p.click('#clsPage [data-cpk="1"]');
  check('— 복사 단추로 그 학생 글을 복사(나이스에 붙여 넣기)', (await p.evaluate(() => window.__copied)) === '가'.repeat(510));
  // 영역 인쇄 — 개세특만 반 전체를 한 표로
  await p.evaluate(() => { window.__printed = []; window.print = () => window.__printed.push(document.getElementById('printArea').innerHTML); });
  check('— 본문 명조 글꼴은 인쇄할 때만 불러온다(아직 없음)', !(await p.$('link[href*="Noto+Serif+KR"]')));
  await p.click('#clsPrArea');
  await p.waitForFunction(() => (window.__printed || []).length === 1);
  const pl = await p.evaluate(() => { const box = document.createElement('div'); box.innerHTML = window.__printed[0];
    return { title: box.querySelector('.pr-nm')?.textContent, id: box.querySelector('.pr-id')?.textContent, cols: [...box.querySelectorAll('.pr-cols th')].map(th => th.textContent),
      rows: [...box.querySelectorAll('tbody tr')].map(tr => [...tr.cells].map(td => td.textContent.trim())), over: box.querySelectorAll('tr.pr-row.over').length,
      repeat: !!box.querySelector('table.pr-list > thead .pr-head') && !!box.querySelector('table.pr-list > thead .pr-cols') }; });
  check('「🖨 개세특 인쇄」 — 개세특만 반 전체를 한 표로(번호·성명·내용·바이트), 넘은 학생 표시', pl.title === '개인별 세부능력 및 특기사항' && pl.id === '1학년 1반 · 3명'
    && pl.cols.join() === '번호,성명,내용,바이트' && pl.rows.length === 3 && pl.rows[0][1] === '김가람' && pl.rows[0][3].startsWith('1,530') && pl.over === 1 && pl.rows[1][2] === '작성 전', pl);
  check('— 쪽이 넘어가면 제목·머리줄이 다음 쪽에도(표 머리)', pl.repeat);
  check('— 인쇄할 때 명조 글꼴을 불러온다', !!(await p.$('link[href*="Noto+Serif+KR"]')));
  // 엑셀로 저장 — 영역마다 시트
  const [xdl] = await Promise.all([p.waitForEvent('download'), p.click('#clsXlsx')]);
  const xf = path.join(TMP, 'cls.xlsx'); await xdl.saveAs(xf);
  const xw = new ExcelJS.Workbook(); await xw.xlsx.readFile(xf);
  const xja = xw.getWorksheet('자율'), xgae = xw.getWorksheet('개세특');
  check('「📥 엑셀로 저장」 — 「1학년 1반 생기부 기재안_날짜.xlsx」, 영역마다 시트(자율·진로·개세특·행특)',
    /^1학년 1반 생기부 기재안_\d{4}-\d{2}-\d{2}\.xlsx$/.test(await p.evaluate(() => window.__dlName)) && xw.worksheets.map(w => w.name).join() === '자율,진로,개세특,행특',
    [await p.evaluate(() => window.__dlName), xw.worksheets.map(w => w.name)]);
  check('— 머리줄 반·번호·이름·영역 이름·바이트, 학생마다 한 줄', xja.getRow(1).values.slice(1).join() === '반,번호,이름,자율·자치활동 특기사항,바이트'
    && xja.rowCount === 4 && xja.getCell('C2').value === '김가람' && String(xja.getCell('D2').value).startsWith('학급 회의에서') && xja.getCell('E2').value > 0, xja.getRow(2).values);
  check('— 한도를 넘은 바이트는 빨갛게', xgae.getCell('E2').value === 1530 && xgae.getCell('E2').font?.color?.argb === 'FFB91C1C', xgae.getCell('E2').font);
  check('— 우리 반 생기부도 자기 반 문서만 읽는다', (await draftReads(p)).every(r => /\/1-1-\d+$/.test(r)));
  if (process.env.SGB_SHOTS){
    await p.evaluate(h => { document.getElementById('printArea').innerHTML = h; }, await p.evaluate(() => window.__printed[0]));
    await p.pdf({ path: path.join(process.env.SGB_SHOTS, '11-print-area.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
    await p.evaluate(() => { document.getElementById('printArea').innerHTML = ''; });
    await shot(p, '#clsPage', '14-cls-gae');
  }
  await p.click('#clsTabs [data-t="all"]');
  await p.waitForSelector('.cls-all');
  if (process.env.SGB_SHOTS){ await p.waitForTimeout(350); await shot(p, '#clsPage', '14-cls-all'); }   // 탭 밑줄이 옮겨 간 뒤에
  await p.click('.cls-all .nm button[data-n="2"]');
  await p.waitForFunction(() => (document.querySelector('#drPane .drp-who')?.textContent || '').includes('최다온'));
  check('— 이름을 누르면 학생별로, 그 학생 작성 칸이 열린 채', (await p.textContent('#stuOut .s-name')) === '최다온'
    && await p.evaluate(() => document.querySelector('#views button.on')?.dataset.view === 'stu'));
  await p.click('#stus .stu[data-n="1"]');
  await p.waitForFunction(() => (document.querySelector('#drPane .drp-who')?.textContent || '').includes('김가람'));
  // 학생 넘기기 — 작성 칸의 ◀ ▶. 손을 멈추기 전에 넘겨도 쓴 것은 저장, 작성 칸은 열린 채로
  await p.fill('#drT-jin', '진로 고침 — 바로 넘김');
  await p.click('#drNext');
  await p.waitForFunction(() => (document.querySelector('#drPane .drp-who')?.textContent || '').includes('최다온'));
  check('▶ — 다음 학생(최다온): 보조자료·명단·작성 칸이 같이 넘어가고 작성 칸은 열린 채', (await p.textContent('#stuOut .s-name')) === '최다온'
    && await p.$eval('#stus .stu.on', b => b.dataset.n) === '2' && (await p.textContent('#drPane .drp-pos')).trim() === '2 / 3');
  check('— 넘기기 전에 쓴 것도 저장', await p.evaluate(() => window.__FS__['saenggibuDraft/1-1-1']?.jin === '진로 고침 — 바로 넘김'));
  await p.click('#stus .stu[data-n="3"]');
  await p.waitForFunction(() => (document.querySelector('#drPane .drp-who')?.textContent || '').includes('정하늘'));
  check('명단에서 골라도 작성 칸은 그 학생으로(열린 채)', await p.isVisible('#drT-ja'));
  check('— 행특 보조자료는 「→ 행특」', (await p.$$eval('#stuOut .card:has-text("행특 예시 문구") .to-btns button', bs => bs.map(b => b.textContent.trim()))).join() === '→ 행특');
  // 행특 — 쓰고, 가리면 화면에서 사라진다(지워지지는 않는다)
  await p.fill('#drT-haeng', '배려심이 깊음.');
  await p.waitForFunction(() => window.__FS__['saenggibuDraft/1-1-3']?.haeng === '배려심이 깊음.');
  await p.check('#drHide');
  await p.waitForSelector('#drOffH');
  check('행특 가리기 — 작성 칸에서 행특이 빠진다(글도 화면에 없음)', !(await p.$('#drT-haeng')) && !(await p.textContent('#stuPanes')).includes('배려심'));
  check('— 행특 보조자료도 화면에서 빠진다', !(await p.textContent('#stuOut')).includes('배려하는 예시'));
  check('— 가려도 지워지지는 않는다', await p.evaluate(() => window.__FS__['saenggibuDraft/1-1-3']?.haeng === '배려심이 깊음.'));
  await p.click('#drClassBtn');
  await p.waitForSelector('#clsPage .cls-all');
  check('— 우리 반 생기부에도 행특이 없다(탭·한눈에 칸·글)', !(await p.$('#clsTabs [data-t="haeng"]')) && (await p.$$('#clsTabs button')).length === 4
    && !(await p.$$eval('.cls-all thead th', ths => ths.map(t => t.textContent.trim()))).includes('행특') && !(await p.textContent('#clsPage')).includes('배려심'));
  const [xdl2] = await Promise.all([p.waitForEvent('download'), p.click('#clsXlsx')]);
  const xf2 = path.join(TMP, 'cls2.xlsx'); await xdl2.saveAs(xf2);
  const xw2 = new ExcelJS.Workbook(); await xw2.xlsx.readFile(xf2);
  check('— 엑셀에도 행특 시트가 없다', xw2.worksheets.map(w => w.name).join() === '자율,진로,개세특', xw2.worksheets.map(w => w.name));
  await p.evaluate(() => { window.__printed = []; });
  await p.click('#clsPrAll');
  await p.waitForFunction(() => (window.__printed || []).length === 1);
  const pall = await p.evaluate(() => { const box = document.createElement('div'); box.innerHTML = window.__printed[0];
    return { pages: box.querySelectorAll('.pr-page:not(.pr-blank)').length, blanks: box.querySelectorAll('.pr-blank').length, haeng: !!box.querySelector('.pr-sec[data-k="haeng"]'), txt: box.textContent }; });
  // 양면 인쇄용이 처음엔 켜져 있다 — 1쪽짜리 학생 뒤마다(맨 끝 빼고) 빈 쪽
  check('— 「🖨 학생마다 인쇄」 — 학생마다 따로(3명, 1쪽 학생 뒤마다 양면용 빈 쪽 2장), 행특 빼고', pall.pages === 3 && pall.blanks === 2 && !pall.haeng && !pall.txt.includes('배려심'), pall);
  await p.click('#views [data-view="stu"]');
  await p.waitForSelector('#drOffH');
  // 닫기 — ✕ 로 닫으면 작성 칸·「→ 자율」 이 사라지고, 다시 열어도 행특은 가려진 채(기억)
  await p.click('#drClose');
  await p.waitForFunction(() => !document.getElementById('stuPanes').classList.contains('dr-open'));
  check('✕ — 작성 칸을 닫으면 칸째로 비우고 「→ 자율」 도 감춘다', !(await p.isVisible('#drPane')) && (await p.$eval('#drPane', el => el.innerHTML)) === ''
    && !(await p.isVisible('#stuOut .to-btns')) && !(await p.$eval('#drOpenBtn', b => b.classList.contains('pri'))));
  await p.click('#drOpenBtn');
  await p.waitForSelector('#drOffH');
  check('— 다시 열어도 행특은 가려진 채(기억)', !(await p.$('#drT-haeng')) && await p.evaluate(() => JSON.parse(localStorage.getItem('ynhs-sgb')).hideHaeng === true));
  // 인쇄 — 반 전체(학생마다 한 장)·이 학생, 행특 빼고 고를 수 있다
  await p.evaluate(() => { window.__printed = []; window.print = () => window.__printed.push(document.getElementById('printArea').innerHTML); });
  const printed = () => p.evaluate(() => { const box = document.createElement('div'); box.innerHTML = window.__printed.at(-1) || '';
    return { pages: box.querySelectorAll('.pr-page:not(.pr-blank)').length, blanks: box.querySelectorAll('.pr-blank').length, names: [...box.querySelectorAll('.pr-nm')].map(b => b.textContent), haeng: !!box.querySelector('.pr-sec[data-k="haeng"]'),
      pageHeads: [...box.querySelectorAll('.pr-page:not(.pr-blank)')].map(pg => [...pg.querySelectorAll('.pr-sec .pr-sh b')].map(b => b.textContent.trim()).join('|')),
      ids: [...box.querySelectorAll('.pr-id')].map(t => t.textContent.trim()), heads: [...box.querySelectorAll('.pr-sec .pr-sh b')].map(b => b.textContent.trim()),
      doc: box.querySelector('.pr-doc')?.textContent.replace(/\s+/g, ' ').trim(), deco: box.querySelectorAll('.pr-chip, .pr-gauge, table.pr-id').length,
      repeat: [...box.querySelectorAll('.pr-page:not(.pr-blank)')].every(s => !!s.querySelector('table.pr-frame > thead .pr-head')),
      over: [...box.querySelectorAll('.pr-sec.over')].map(a => a.dataset.k), foot: [...box.querySelectorAll('.pr-foot')].map(f => f.textContent.replace(/\s+/g, ' ')), txt: box.textContent }; });
  await p.click('#drPrint summary');
  check('인쇄 메뉴 — 행특을 가려 두었으면 「행특 빼고 인쇄」 가 켜져 있다', await p.isChecked('#drPrNoH'));
  await p.click('#drPrint [data-pr="all"]');
  await p.waitForFunction(() => (window.__printed || []).length === 1);
  const pa = await printed();
  check('우리 반 전체 인쇄 — 학생마다 따로(3명 + 양면용 빈 쪽 2장), 행특 빼고', pa.pages === 3 && pa.blanks === 2 && pa.names[0] === '김가람' && !pa.haeng && !pa.txt.includes('배려심'), pa);
  // 문서처럼(선생님: 색 카드는 「너무 AI스러워」, 생기부 양식 표는 「더 안예뻐짐」 2026-10-28) — 남색 하나·가는 줄·본문 명조, 칩·막대·양식 표 없이
  check('— 문서처럼: 이름 옆 학년·반·번호, 오른쪽에 「학교생활기록부 기재안」·날짜, 영역 제목, 칩·막대·양식 표 없음', pa.ids[0] === '1학년 1반 1번'
    && /^학교생활기록부 기재안 \d{4}\. \d{1,2}\. \d{1,2}\.$/.test(pa.doc) && pa.heads.slice(0, 3).join('|') === '자율·자치활동 특기사항|진로활동 특기사항|개인별 세부능력 및 특기사항' && pa.deco === 0, pa);
  check('— 학생마다 표 하나 — 두 장을 넘기면 다음 장에도 이름·학번(표 머리)', pa.repeat);
  check('— 한도를 넘은 칸은 표시(개세특), 아래에 쪽 번호·「행특 제외」', pa.over.join() === 'gae' && pa.foot[0].includes('1 / 3') && pa.foot[2].includes('3 / 3')
    && pa.foot[0].includes('행동특성 및 종합의견 제외'), pa);
  check('— 자율 글은 들어가고, 빼 둔 내용·메모는 안 들어간다', pa.txt.includes('학급 회의에서') && !pa.txt.includes('빼 둔 문장') && !pa.txt.includes('진로 희망 다시'), pa.txt.slice(0, 200));
  check('— 고르면 메뉴가 닫힌다', !(await p.$eval('#drPrint', d => d.open)));
  await p.click('#drPrint summary');
  await p.uncheck('#drPrNoH');
  await p.click('#drPrint [data-pr="one"]');
  await p.waitForFunction(() => (window.__printed || []).length === 2);
  const p1 = await printed();
  check('이 학생 인쇄 — 한 장(빈 쪽 없음), 「행특 빼고」 를 끄면 행특도', p1.pages === 1 && !p1.blanks && p1.names[0] === '정하늘' && p1.ids[0] === '1학년 1반 3번' && p1.haeng
    && p1.heads.includes('행동특성 및 종합의견') && p1.txt.includes('배려심이 깊음.'), p1);
  // 개세특·행특은 비어 있으면 그 칸을 찍지 않는다(선생님 요청 2026-10-28). 자율·진로는 비어도 「작성 전」 으로 찍는다
  const AJ = '자율·자치활동 특기사항', JN = '진로활동 특기사항', GS = '개인별 세부능력 및 특기사항', HT = '행동특성 및 종합의견';
  check('— 개세특이 비어 있으면 그 칸이 없다(정하늘: 자율·진로·행특만)', p1.pageHeads[0] === [AJ, JN, HT].join('|'), p1.pageHeads);
  check('— 반 전체 인쇄도 학생마다 — 개세특을 쓴 김가람만 개세특, 빈 학생은 자율·진로만', pa.pageHeads.join(' / ') === [[AJ, JN, GS], [AJ, JN], [AJ, JN]].map(x => x.join('|')).join(' / '), pa.pageHeads);
  await p.click('#stus .stu[data-n="1"]');
  await p.waitForFunction(() => (document.querySelector('#drPane .drp-who')?.textContent || '').includes('김가람'));
  await p.click('#drPrint summary');
  await p.uncheck('#drPrNoH');
  await p.click('#drPrint [data-pr="one"]');
  await p.waitForFunction(() => (window.__printed || []).length === 3);
  const p0 = await printed();
  check('— 행특도 비어 있으면 찍지 않는다(김가람 — 「행특 빼고」 를 꺼도)', p0.names[0] === '김가람' && !p0.haeng && p0.pageHeads[0] === [AJ, JN, GS].join('|'), p0.pageHeads);
  if (process.env.SGB_SHOTS){ await p.evaluate(h => { document.getElementById('printArea').innerHTML = h; }, (await p.evaluate(() => window.__printed[0])));
    await p.pdf({ path: path.join(process.env.SGB_SHOTS, '11-print-class.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true }); }
  if (process.env.SGB_SHOTS){ await p.uncheck('#drHide'); await p.waitForSelector('#drT-haeng'); await p.click('#stus .stu[data-n="1"]');
    await p.waitForFunction(() => (document.querySelector('#drPane .drp-who')?.textContent || '').includes('김가람')); await shot(p, '#stuPanes', '10-draft-1700'); }
  // 다른 반 학생 — 김 선생님은 3학년 2반 학생에게 「✏️ 작성」 이 없고, 열어 둔 작성 칸도 감춘다
  await p.click('.cls-pc .cl-grade[data-g="3"]').catch(() => {});
  await p.click('.cls-pc .cl-item[data-k="3-2"]');
  await p.waitForSelector('#stus .stu[data-n="5"]');
  await p.click('#stus .stu[data-n="5"]');
  await p.waitForFunction(() => (document.querySelector('#stuOut .s-name')?.textContent || '').includes('박'));
  check('다른 반 학생 — 「✏️ 작성」 이 없고 작성 칸도 닫힌다, 「↗ 새 창」 도 없다', !(await p.$('#drOpenBtn')) && !(await p.isVisible('#drPane')) && !(await p.$('#soloBtn')));
  check('— 그 반 작성 문서는 읽지 않는다', (await draftReads(p)).every(r => /\/1-1-\d+$/.test(r)), await draftReads(p));
  check('오류 없음(담임)', p.errors.length === 0, p.errors);
  await keep(p);
  await p.context().close();
  // 노트북(1100) — 작성 칸을 띄우면 반·명단 칸을 접어 보조자료와 나란히(겹치지 않게)
  {
    const q = await openAs(KIM);
    await q.waitForSelector('#stus .stu');
    await q.click('#stus .stu[data-n="1"]');
    await q.waitForSelector('#drOpenBtn');
    await q.click('#drOpenBtn');
    await q.waitForSelector('#drT-ja', { state: 'visible' });
    const lay = await q.evaluate(() => { const s = document.querySelector('#stuOut .sheet').getBoundingClientRect(), d = document.getElementById('drPane').getBoundingClientRect();
      return { cls: !!document.querySelector('.p-classes').offsetParent, roster: !!document.querySelector('.p-roster').offsetParent, sheet: [Math.round(s.left), Math.round(s.right)], pane: [Math.round(d.left), Math.round(d.right)], w: innerWidth }; });
    check('노트북 — 반·명단 칸을 접고 보조자료 | 작성 칸 반반(겹치지 않음)', !lay.cls && !lay.roster && lay.pane[0] >= lay.sheet[1]
      && lay.pane[1] <= lay.w + 1 && Math.abs((lay.pane[1] - lay.pane[0]) - lay.w / 2) <= 6, lay);
    if (process.env.SGB_SHOTS) await shot(q, '#stuPanes', '10-draft-1100');
    await q.click('#drClose');
    await q.waitForFunction(() => !!document.querySelector('.p-roster').offsetParent);
    check('— 닫으면 반·명단 칸이 돌아온다', await q.isVisible('#stus'));
    await q.context().close();
  }
  // 다른 반 담임 — 자기 반(3학년 2반)만
  {
    const q = await openAs(LEE, { width: 1700 });
    await q.waitForSelector('#stus .stu');
    check("다른 반 담임(명단에 '3-02') — 처음 열면 3학년 2반", (await q.textContent('.roster-head')).includes('3학년 2반'));
    await q.click('#clsTab');
    await q.waitForSelector('#clsPage .cls-all tbody tr');
    check('— 「📘 우리 반 생기부」 는 3학년 2반만(반 고르는 칸 없음)', (await q.textContent('.cls-ttl b')) === '3학년 2반 생기부' && !(await q.$('#clsG'))
      && (await q.$$('.cls-all tbody tr')).length === 1 && (await draftReads(q)).every(r => /\/3-2-\d+$/.test(r)), await draftReads(q));
    await q.click('#views [data-view="stu"]');
    await q.waitForSelector('#stus .stu[data-n="5"]');
    await q.click('#stus .stu[data-n="5"]');
    await q.waitForSelector('#drOpenBtn');
    await q.click('#drOpenBtn');
    await q.waitForSelector('#drT-ja', { state: 'visible' });
    check('— 그 반 학생에게는 「✏️ 작성」', (await q.textContent('#drPane .drp-who')).includes('박 나래'));
    await q.click('.cls-pc .cl-grade[data-g="1"]').catch(() => {});
    await q.click('.cls-pc .cl-item[data-k="1-1"]');
    await q.click('#stus .stu[data-n="1"]');
    await q.waitForFunction(() => (document.querySelector('#stuOut .s-name')?.textContent || '') === '김가람');
    check('— 1학년 1반 학생은 작성 칸 없음, 그 반 작성 문서는 읽지 않는다', !(await q.$('#drOpenBtn')) && !(await q.isVisible('#drPane'))
      && (await draftReads(q)).every(r => /\/3-2-\d+$/.test(r)), await draftReads(q));
    await q.context().close();
  }
  // 관리자 — 모든 반, 김 선생님이 쓴 글을 본다. 폰은 작성 칸이 화면 가득
  {
    const r = await openAs(ADMIN, { width: 1700 });
    await r.waitForSelector('#stus .stu');
    await r.click('#stus .stu[data-n="1"]');
    await r.waitForSelector('#drOpenBtn');
    await r.click('#drOpenBtn');
    await r.waitForFunction(() => (document.getElementById('drT-ja')?.value || '').startsWith('학급 회의에서'));
    check('관리자 — 1학년 1반 학생에게도 「✏️ 작성」, 김 선생님이 쓴 글(누가 썼는지도)', (await r.textContent('#drSaved')).includes('kim'));
    await r.setViewportSize({ width: 390, height: 800 });
    await r.waitForTimeout(200);
    check('폰 — 작성 칸이 화면 가득(보조자료는 감춤), 가로로 넘치지 않는다', await r.isVisible('#drT-ja') && !(await r.isVisible('#stuOut'))
      && await r.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), await r.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth })));
    if (process.env.SGB_SHOTS) await r.screenshot({ path: path.join(process.env.SGB_SHOTS, '10-draft-phone.png') });
    await r.click('#drClose');
    await r.waitForSelector('#stuOut .card');
    check('폰 — ✕ 로 보조자료로 돌아오고, 폰에서는 「→ 자율」 이 늘 보인다(작성 칸과 같이 못 보므로)', await r.isVisible('#stuOut .to-btns'));
    await r.click('#stuOut .card:has-text("수학 대중화 강연") [data-to="jin"]');
    await r.waitForFunction(() => (window.__FS__['saenggibuDraft/1-1-1']?.jin || '').endsWith('수학 대중화 강연을 청취함.'));
    check('폰 — 작성 칸이 닫혀 있어도 「→ 진로」 는 저장된 글 뒤에 붙는다', await r.evaluate(() => window.__FS__['saenggibuDraft/1-1-1'].jin === '진로 고침 — 바로 넘김 수학 대중화 강연을 청취함.'));
    check('오류 없음(관리자)', r.errors.length === 0, r.errors);
    await r.context().close();
  }
  // 관리자 — 「📘 반별 생기부」: 학년·반을 골라 본다
  {
    const r = await openAs(ADMIN, { width: 1700 });
    await r.waitForSelector('#stus .stu');
    check('관리자 — 위쪽 탭은 「📘 반별 생기부」', (await r.textContent('#clsTab')).trim() === '📘 반별 생기부');
    await r.click('#clsTab');
    await r.waitForSelector('#clsPage .cls-all tbody tr');
    check('— 처음은 1학년 1반, 학년·반 고르는 칸', (await r.textContent('.cls-ttl b')) === '1학년 1반 생기부' && await r.isVisible('#clsG') && await r.isVisible('#clsC'));
    await r.selectOption('#clsG', '3');
    await r.waitForFunction(() => document.querySelector('.cls-ttl b')?.textContent === '3학년 2반 생기부');
    check('— 3학년을 고르면 그 학년 첫 반(3학년 2반)', (await r.$$('.cls-all tbody tr')).length === 1);
    await r.setViewportSize({ width: 390, height: 800 });
    await r.click('#clsTabs [data-t="ja"]');
    await r.waitForSelector('.cls-area');
    check('폰 — 우리 반 생기부가 가로로 넘치지 않는다', await r.evaluate(() => { const w = document.querySelector('.cls-wrap');
      return document.documentElement.scrollWidth <= innerWidth + 1 && w.scrollWidth <= w.clientWidth + 1; }));
    if (process.env.SGB_SHOTS) await r.screenshot({ path: path.join(process.env.SGB_SHOTS, '14-cls-phone.png') });
    check('오류 없음(반별 생기부)', r.errors.length === 0, r.errors);
    await r.context().close();
  }
  // 관리자 — 본 창 작성 칸의 「📘 반 전체」 로도(신고 2026-10-28 — 본 창에서도 되는지)
  {
    const r = await openAs(ADMIN, { width: 1700 });
    await r.waitForSelector('#stus .stu');
    await r.click('#stus .stu[data-n="1"]');
    await r.waitForSelector('#drOpenBtn');
    await r.click('#drOpenBtn');
    await r.waitForSelector('#drClassBtn');
    await r.click('#drClassBtn');
    await r.waitForSelector('#clsPage .cls-all tbody tr', { timeout: 3000 }).catch(() => {});
    check('관리자 본 창 — 작성 칸 「📘 반 전체」 → 그 학생 반(1학년 1반) 생기부, 고르는 칸', (await txt(r, '.cls-ttl b')) === '1학년 1반 생기부' && await r.isVisible('#clsG')
      && !(await r.$('#clsBack')));
    check('오류 없음(관리자 반 전체)', r.errors.length === 0, r.errors);
    await r.context().close();
  }
  // 관리자가 담임이기도 하면 — 그래도 「반별 생기부」(고르는 칸이 있으니), 처음은 자기 반
  {
    const roles = STORE['acl/gradeRoles'];
    STORE['acl/gradeRoles'] = { ...roles, homerooms: { ...roles.homerooms, [ADMIN]: '3-02' } };
    const r = await openAs(ADMIN, { width: 1700 });
    await r.waitForSelector('#stus .stu');
    check('관리자이면서 담임 — 탭은 「📘 반별 생기부」', (await r.textContent('#clsTab')).trim() === '📘 반별 생기부');
    await r.click('#clsTab');
    await r.waitForSelector('#clsPage .cls-all tbody tr');
    check('— 처음은 자기 반(3학년 2반), 고르는 칸도 있다', (await r.textContent('.cls-ttl b')) === '3학년 2반 생기부' && await r.isVisible('#clsG'));
    await r.context().close();
    STORE['acl/gradeRoles'] = roles;
  }
}
// 3-7 반·명단 숨기기 · 작성 칸 넓이 끌기 · 단독 개인별 조회(새 창) — 창 두 개를 띄워 놓고 작업할 때(선생님 요청 2026-10-28)
{
  const p = await openAs(KIM, { width: 1700 });
  await p.waitForSelector('#stus .stu');
  await p.click('#stus .stu[data-n="1"]');
  await p.waitForSelector('#listOffBtn');
  const w0 = await p.$eval('#stuOut', el => el.getBoundingClientRect().width);
  await p.click('#listOffBtn');
  await p.waitForFunction(() => document.getElementById('stuPanes').classList.contains('list-off'));
  const w1 = await p.$eval('#stuOut', el => el.getBoundingClientRect().width);
  check('「« 숨기기」 — 반·명단을 숨기고 보조자료가 넓어진다, 위쪽 줄(☰ 1학년 1반 · 다음 ▶)', !(await p.isVisible('.p-classes')) && !(await p.isVisible('.p-roster'))
    && w1 > w0 + 300 && await p.isVisible('#mNav') && (await p.textContent('#mBack')).includes('☰') && (await p.textContent('#mBack')).includes('1학년 1반'), { w0, w1 });
  await p.click('#mNav .m-step[data-n="2"]');
  await p.waitForFunction(() => document.querySelector('#stuOut .s-name')?.textContent === '최다온');
  check('— 위쪽 줄 ▶ 로 다음 학생, 숨긴 채로', await p.$eval('#stuPanes', el => el.classList.contains('list-off')));
  check('— 숨긴 것을 기억한다', await p.evaluate(() => JSON.parse(localStorage.getItem('ynhs-sgb')).listOff === true));
  // 작성 칸 넓이 — 사이 막대를 끈다
  await p.click('#drOpenBtn');
  await p.waitForSelector('#drT-ja', { state: 'visible' });
  const sp = await p.$eval('#drSplit', el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 240 }; });
  const pw0 = await p.$eval('#drPane', el => el.getBoundingClientRect().width);
  await p.mouse.move(sp.x, sp.y); await p.mouse.down(); await p.mouse.move(sp.x - 200, sp.y, { steps: 6 }); await p.mouse.up();
  const pw1 = await p.$eval('#drPane', el => el.getBoundingClientRect().width);
  check('사이 막대를 끌면 작성 칸 넓이가 바뀐다(왼쪽으로 200 → 200 넓게)', Math.abs((pw1 - pw0) - 200) <= 12, { pw0, pw1 });
  check('— 넓이를 기억한다', await p.evaluate(() => JSON.parse(localStorage.getItem('ynhs-sgb')).drFrac > 0.5));
  const sp2 = await p.$eval('#drSplit', el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 240 }; });
  await p.mouse.move(sp2.x, sp2.y); await p.mouse.down(); await p.mouse.move(sp2.x - 2000, sp2.y, { steps: 6 }); await p.mouse.up();
  const lim = await p.evaluate(() => { const d = document.getElementById('stuOut').getBoundingClientRect().width, w = document.getElementById('drPane').getBoundingClientRect().width; return w / (d + w); });
  check('— 끝까지 끌어도 70% 까지', lim <= 0.71 && lim >= 0.68, lim);
  await p.dblclick('#drSplit');
  const half = await p.evaluate(() => [document.getElementById('stuOut').getBoundingClientRect().width, document.getElementById('drPane').getBoundingClientRect().width].map(Math.round));
  check('— 두 번 누르면 반반', Math.abs(half[0] - half[1]) <= 4, half);
  await p.focus('#drSplit');
  await p.keyboard.press('ArrowRight');
  const pw2 = await p.$eval('#drPane', el => el.getBoundingClientRect().width);
  check('— ← → 키로도(→ 는 작성 칸을 좁게)', pw2 < half[1] - 10, { pw2, half });
  // 손잡이(‹ ›) — 끌 수 있다는 표시(선생님 요청 2026-10-28). 막대보다 넓어서 가장자리를 잡아도 끌린다
  await p.dblclick('#drSplit');
  const grip = await p.evaluate(() => { const g = document.querySelector('#drSplit .dr-grip').getBoundingClientRect(), d = document.getElementById('drPane').getBoundingClientRect(),
    s = document.getElementById('drSplit').getBoundingClientRect();
    return { cx: g.left + g.width / 2, cy: g.top + g.height / 2, w: g.width, h: g.height, line: d.left, my: s.top + s.height / 2, title: document.getElementById('drSplit').title,
      svg: !!document.querySelector('#drSplit .dr-grip svg path') }; });
  check('사이 막대 가운데에 작은 손잡이(‹ ›) — 경계선 위, 높이 가운데, 「끌어서 넓이 조절」', Math.abs(grip.cx - grip.line) <= 2 && grip.w >= 14 && grip.w <= 24
    && grip.h >= 30 && Math.abs(grip.cy - grip.my) <= 2 && grip.title.includes('끌어서') && grip.svg, grip);
  const pw4 = await p.$eval('#drPane', el => el.getBoundingClientRect().width);
  await p.mouse.move(grip.cx + 7, grip.cy); await p.mouse.down(); await p.mouse.move(grip.cx - 100, grip.cy, { steps: 5 }); await p.mouse.up();
  const pw5 = await p.$eval('#drPane', el => el.getBoundingClientRect().width);
  check('— 손잡이 가장자리(막대 밖)를 잡고 끌어도 넓이가 바뀐다', Math.abs((pw5 - pw4) - 107) <= 12, { pw4, pw5 });
  if (process.env.SGB_SHOTS){ await p.dblclick('#drSplit'); await p.mouse.move(5, 300); await p.waitForTimeout(200); await shot(p, '#stuPanes', '12-list-off-1700'); }
  // 종합검색의 「✏️ 작성하러 가기」 — 앱이 보낸 학생을 학생별로 열고 작성 칸을 띄운다(쓸 수 있는 학생만). 앱 대신 이 창이 자기에게 보낸다(맨 위 창이라 parent = 자기)
  await p.evaluate(() => window.postMessage({ type: 'sgb-open', k: '1-1-3', dr: 1 }, location.origin));
  await p.waitForFunction(() => document.querySelector('#stuOut .s-name')?.textContent === '정하늘' && (document.querySelector('#drPane .drp-who')?.textContent || '').includes('정하늘'));
  check('「✏️ 작성하러 가기」 로 오면 — 그 학생(1-1-3)을 학생별로 열고 작성 칸까지', await p.isVisible('#drT-ja'));
  await p.evaluate(() => window.postMessage({ type: 'sgb-open', k: '3-2-5', dr: 1 }, location.origin));
  await p.waitForFunction(() => (document.querySelector('#stuOut .s-name')?.textContent || '').includes('나래'));
  check('— 쓸 수 없는 학생(다른 반)이면 학생만 열고 작성 칸은 없다', !(await p.isVisible('#drPane')) && !(await p.$('#drOpenBtn')));
  await p.evaluate(() => window.postMessage({ type: 'sgb-open', k: '1-1-2', dr: 1 }, 'https://kyunghwanp.github.io'));
  await p.waitForFunction(() => document.querySelector('#stuOut .s-name')?.textContent === '최다온');
  // ☰ — 반·명단을 다시
  await p.click('#mBack');
  await p.waitForFunction(() => !document.getElementById('stuPanes').classList.contains('list-off'));
  check('☰ — 반·명단이 돌아온다', await p.isVisible('.p-roster') && await p.isVisible('.p-classes'));
  // 「↗ 새 창」 — 이 학생만 따로
  await p.evaluate(() => { const o = window.open; window.__wo = []; window.open = function (...a){ window.__wo.push(a); return o.apply(this, a); }; });
  const [pop] = await Promise.all([p.context().waitForEvent('page'), p.click('#soloBtn')]);
  await pop.waitForLoadState();
  const swo = await p.evaluate(() => window.__wo[0]);
  check('「↗ 새 창」 — 이 학생만 따로, 팝업 창으로(이름 sgbSolo — 다시 누르면 같은 창)', /saenggibu\.html\?solo=1&k=1-1-2/.test(pop.url()) && swo[1] === 'sgbSolo' && /popup=yes/.test(swo[2]), [pop.url(), swo]);
  await pop.close();
  check('오류 없음(목록 숨기기·넓이)', p.errors.length === 0, p.errors);
  await p.context().close();
}
// 좁은 칸 위쪽 줄 — 사진·이름·활동 목록이 위로 지나가면 이름·반 번호·참여한 활동을 한 줄로(선생님 요청 2026-10-28). 넓은 화면(오른쪽 목차)은 없음 · 폰은 아래 따로
{
  const q = await openAs(KIM, { width: 1100 });
  await q.waitForSelector('#stus .stu');
  await q.click('#stus .stu[data-n="1"]');
  await q.waitForSelector('#drOpenBtn');
  await q.click('#drOpenBtn');
  await q.waitForSelector('#drT-ja', { state: 'visible' });
  check('노트북 반 칸 — 처음(머리가 보일 때)은 위쪽 줄이 숨어 있다', !(await q.$eval('#sMini', el => el.classList.contains('on'))));
  const scrollTo = y => q.evaluate(y => { const o = document.getElementById('stuOut'); o.scrollTop = y; o.dispatchEvent(new Event('scroll')); }, y);
  await scrollTo(await q.$eval('#stuOut .s-head', el => el.offsetTop + el.offsetHeight + 80));
  await q.waitForFunction(() => document.getElementById('sMini').classList.contains('on'));
  await q.waitForTimeout(250);   // 나타나는 움직임(0.15초)이 끝난 뒤에 잰다
  const mb = await q.evaluate(() => { const m = document.querySelector('#sMini .s-mini-in').getBoundingClientRect(), nav = document.getElementById('mNav').getBoundingClientRect(),
    out = document.getElementById('stuOut').getBoundingClientRect();
    return { top: Math.round(m.top), navBottom: Math.round(nav.bottom), h: Math.round(m.height), left: Math.round(m.left), right: Math.round(m.right), outL: Math.round(out.left), outR: Math.round(out.right),
      who: document.querySelector('#sMini .s-mini-who').textContent.replace(/\s+/g, ' ').trim(), acts: [...document.querySelectorAll('#sMini .s-mini-acts button')].map(b => b.textContent.trim()),
      photo: !!document.querySelector('#sMini img'), op: getComputedStyle(document.querySelector('#sMini .s-mini-in')).opacity }; });
  check('내려가면 위쪽 줄 — 이동 줄(☰ · ▶) 바로 아래, 칸 너비 가득', Math.abs(mb.top - mb.navBottom) <= 1 && mb.left <= mb.outL + 1 && mb.right >= mb.outR - 1, mb);
  // 활동은 잘리지 않게 다 보인다 — 칸이 좁으면 줄을 바꾼다(선생님 요청 2026-10-28: 「짤리지 않고 다 볼 수 있게」)
  const full3 = await q.evaluate(() => { const bar = document.querySelector('#sMini .s-mini-in').getBoundingClientRect(), acts = document.querySelector('#sMini .s-mini-acts');
    const bs = [...acts.querySelectorAll('button')].map(b => b.getBoundingClientRect());
    return { inside: bs.every(r => r.left >= bar.left - 1 && r.right <= bar.right + 1 && r.bottom <= bar.bottom + 1), rows: new Set(bs.map(r => Math.round(r.top))).size,
      noScroll: acts.scrollWidth <= acts.clientWidth + 1, clipped: [...acts.querySelectorAll('button')].some(b => b.scrollWidth > b.clientWidth + 1) }; });
  check('— 활동 칩이 모두 위쪽 줄 안에 다 보인다(옆으로 숨는 것·말줄임 없이), 좁으면 줄바꿈', full3.inside && full3.noScroll && !full3.clipped && full3.rows >= 2, full3);
  check('— 사진 없이 이름·반 번호·참여한 활동 3', mb.who === '김가람 1학년 1반 1번' && mb.acts.length === 3 && mb.acts[0].includes('진로탐색 로봇공학 캠프') && !mb.photo, mb);
  check('— 나타나면 또렷하게(투명 아님)', mb.op === '1', mb.op);
  if (process.env.SGB_SHOTS) await q.screenshot({ path: path.join(process.env.SGB_SHOTS, '15-mini-1100.png'), clip: { x: 0, y: 0, width: 1100, height: 330 } });
  // 첫 카드(로봇 캠프) — 머리를 지나 조금 내려간 상태라 위로 올라와야 한다
  await q.click('#sMini .s-mini-acts button:has-text("진로탐색 로봇공학 캠프")');
  const robotCard = () => q.evaluate(() => { const c = [...document.querySelectorAll('#stuOut .card[data-a]')].find(x => x.textContent.includes('진로탐색 로봇공학 캠프')).getBoundingClientRect(),
    m = document.querySelector('#sMini .s-mini-in').getBoundingClientRect(); return { cardTop: Math.round(c.top), barBottom: Math.round(m.bottom), on: document.getElementById('sMini').classList.contains('on') }; });
  await q.waitForFunction(() => { const c = [...document.querySelectorAll('#stuOut .card[data-a]')].find(x => x.textContent.includes('진로탐색 로봇공학 캠프')).getBoundingClientRect(),
    m = document.querySelector('#sMini .s-mini-in').getBoundingClientRect(); return c.top >= m.bottom - 1 && c.top <= m.bottom + 40; }, null, { timeout: 4000 }).catch(() => {});
  const vt = await robotCard();
  check('— 활동을 누르면 그 카드로(위쪽 줄에 가리지 않게)', vt.cardTop >= vt.barBottom - 1 && vt.cardTop <= vt.barBottom + 40, vt);
  await scrollTo(0);
  await q.waitForFunction(() => !document.getElementById('sMini').classList.contains('on'));
  check('— 맨 위로 올리면 다시 숨는다', true);
  // 넓은 화면(작성 칸을 닫은 FHD — 오른쪽 목차)에는 없다
  await q.click('#drClose');
  await q.setViewportSize({ width: 1900, height: 900 });
  await q.waitForFunction(() => getComputedStyle(document.getElementById('sMini')).display === 'none');
  check('넓은 화면(오른쪽 목차)에는 위쪽 줄이 없다', true);
  check('오류 없음(위쪽 줄)', q.errors.length === 0, q.errors);
  await q.context().close();
}
// 폰도 위쪽 줄(선생님 「스티키는 없네… 모바일에선」 2026-10-29) — 폰은 칸이 아니라 화면(#body)이 스크롤된다.
// 이동 줄(← 반 · 다음 ▶)은 화면 맨 위에 잘리지 않게 붙고(전에는 위 12px 가 잘렸다), 그 바로 아래 이름 · 참여한 활동.
// 폭이 좁아 활동은 한 줄로 두고 옆으로 밀어 본다(줄을 바꾸면 활동이 많을 때 화면을 반쯤 덮는다)
{
  const q = await openAs(KIM, { width: 390, mobile: true });
  await q.waitForSelector('#stus .stu');
  await q.click('#stus .stu[data-n="1"]');
  await q.waitForSelector('#stuOut .s-name');
  await q.waitForTimeout(200);
  check('폰 — 처음(머리가 보일 때)은 위쪽 줄이 숨어 있다', !(await q.$eval('#sMini', el => el.classList.contains('on'))));
  const scroll = y => q.evaluate(y => { const b = document.getElementById('body'); b.scrollTop = y; b.dispatchEvent(new Event('scroll')); }, y);
  await scroll(await q.evaluate(() => { const b = document.getElementById('body'); return b.scrollTop + document.querySelector('#stuOut .s-head').getBoundingClientRect().bottom - b.getBoundingClientRect().top + 60; }));
  await q.waitForFunction(() => document.getElementById('sMini').classList.contains('on'), null, { timeout: 3000 }).catch(() => {});
  await q.waitForTimeout(250);   // 나타나는 움직임(0.15초)이 끝난 뒤에 잰다
  const pm = await q.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), body = r('#body'), nav = r('#mNav'), bar = r('#sMini .s-mini-in');
    const acts = document.querySelector('#sMini .s-mini-acts'), bs = [...acts.querySelectorAll('button')].map(b => b.getBoundingClientRect());
    return { on: document.getElementById('sMini').classList.contains('on'), op: getComputedStyle(document.querySelector('#sMini .s-mini-in')).opacity,
      bodyTop: Math.round(body.top), navTop: Math.round(nav.top), navBottom: Math.round(nav.bottom), barTop: Math.round(bar.top), barH: Math.round(bar.height),
      left: Math.round(bar.left), right: Math.round(bar.right), vw: innerWidth, rows: new Set(bs.map(x => Math.round(x.top))).size, n: bs.length,
      who: document.querySelector('#sMini .s-mini-who').innerText.replace(/\s+/g, ' ').trim(), pageX: document.documentElement.scrollWidth <= innerWidth + 1 }; });
  check('폰 — 내려도 이동 줄(← 1학년 1반 · 다음 ▶)이 잘리지 않고 화면 맨 위에 붙는다', pm.navTop === pm.bodyTop, pm);
  check('— 머리가 지나가면 그 바로 아래 위쪽 줄(또렷하게): 이름 · 참여한 활동 3, 화면 너비 가득', pm.on && pm.op === '1' && Math.abs(pm.barTop - pm.navBottom) <= 1
    && pm.left <= 0 && pm.right >= pm.vw && pm.who === '김가람' && pm.n === 3, pm);
  check('— 활동은 한 줄(옆으로 밀어 봄)이라 화면을 덮지 않는다 · 페이지는 가로로 넘치지 않는다', pm.on && pm.barH > 0 && pm.rows === 1 && pm.barH <= 52 && pm.pageX, pm);
  // 활동을 누르면 그 카드로 — 이동 줄 · 위쪽 줄에 가리지 않게. 맨 끝 칩(옆으로 밀어야 보이는 것)을 누른다
  const vcard = id => [...document.querySelectorAll(`#stuOut .card[data-a="${id}"]`)].find(c => c.getClientRects().length && !c.closest('.vol-split'));   // 봉사는 접힌 카드 말고 누가기록 표로 간다 — 보이는 카드만
  const goId = await q.evaluate(src => { const vc = (0, eval)('(' + src + ')'); return [...document.querySelectorAll('#sMini .s-mini-acts button')].reverse().find(b => vc(b.dataset.go))?.dataset.go; }, vcard.toString());
  await q.click(`#sMini .s-mini-acts button[data-go="${goId}"]`, { timeout: 3000 }).catch(() => {});   // 안 보이면 아래 검사가 실패로 알린다
  // 맨 끝 카드는 더 내려갈 곳이 없으면 위쪽 줄 바로 밑까지 못 올라온다 — 그때는 맨 아래까지 내려가 위쪽 줄 아래에 보이면 된다
  const under = id => { const b = document.getElementById('body'), c = [...document.querySelectorAll(`#stuOut .card[data-a="${id}"]`)].find(x => x.getClientRects().length && !x.closest('.vol-split'))?.getBoundingClientRect(),
    m = document.querySelector('#sMini .s-mini-in').getBoundingClientRect(), end = b.scrollTop + b.clientHeight >= b.scrollHeight - 2;
    return { cardTop: Math.round(c?.top ?? -999), barBottom: Math.round(m.bottom), end, ok: !!c && c.top >= m.bottom - 1 && (c.top <= m.bottom + 40 || end) }; };
  await q.waitForFunction(([src, id]) => (0, eval)('(' + src + ')')(id).ok, [under.toString(), goId], { timeout: 4000 }).catch(() => {});   // 부드럽게 굴러가는 동안 기다린다
  const pc = { id: goId, ...(await q.evaluate(under, goId)) };
  check('— 활동을 누르면 그 카드로(두 줄에 가리지 않게)', pc.ok, pc);
  await scroll(0);
  await q.waitForFunction(() => !document.getElementById('sMini').classList.contains('on'), null, { timeout: 3000 }).catch(() => {});
  check('— 맨 위로 올리면 다시 숨는다', !(await q.$eval('#sMini', el => el.classList.contains('on'))));
  if (process.env.SGB_SHOTS) await q.screenshot({ path: path.join(process.env.SGB_SHOTS, '15-mini-phone.png') });
  check('오류 없음(폰 위쪽 줄)', q.errors.length === 0, q.errors);
  await q.context().close();
}
{
  const q = await openAs(KIM, { width: 960 });
  await q.waitForSelector('#stus .stu');
  const mainSt = await q.evaluate(() => localStorage.getItem('ynhs-sgb'));
  await q.goto(ORIGIN + '/test/saenggibu.html?solo=1&k=1-1-2');
  await q.waitForFunction(() => document.querySelector('#stuOut .s-name')?.textContent === '최다온');
  check('단독 개인별 조회 — 그 학생만(반·명단·화면 탭 없음), 제목 「개인별 조회」', await q.evaluate(() => document.documentElement.classList.contains('solo'))
    && !(await q.isVisible('.p-classes')) && !(await q.isVisible('.p-roster')) && !(await q.isVisible('#views')) && (await q.textContent('.top .ttl')).includes('개인별 조회'));
  check('— 위쪽 줄 ◀ 1 · 3 ▶ (☰ 단추·새 창 단추는 없다)', await q.isVisible('#mNav') && !(await q.isVisible('#mBack')) && (await q.$$('#mNav .m-step')).length === 2 && !(await q.$('#soloBtn')));
  await q.click('#mNav .m-step[data-n="3"]');
  await q.waitForFunction(() => document.querySelector('#stuOut .s-name')?.textContent === '정하늘');
  check('— ▶ 로 다음 학생', true);
  await q.fill('#hakbun', '10101');
  await q.press('#hakbun', 'Enter');
  await q.waitForFunction(() => document.querySelector('#stuOut .s-name')?.textContent === '김가람');
  check('— 학번 + Enter 로 그 학생', true);
  await q.fill('#hakbun', '최다');
  await q.press('#hakbun', 'Enter');
  await q.waitForFunction(() => document.querySelector('#stuOut .s-name')?.textContent === '최다온');
  check('— 이름 + Enter 로도(명단이 없으니 바로 그 학생)', true);
  await q.click('#drOpenBtn');
  await q.waitForSelector('#drT-ja', { state: 'visible' });
  check('— 「✏️ 작성」 도 된다(담임)', (await q.textContent('#drPane .drp-who')).includes('최다온'));
  if (process.env.SGB_SHOTS) await q.screenshot({ path: path.join(process.env.SGB_SHOTS, '13-solo-960.png') });
  // 새 창의 작성 칸 「📘 반 전체」 — 같은 창에서 우리 반 생기부로, 「← 학생으로」 로 돌아온다
  // (선생님 신고 2026-10-28: 「작성 화면에서 반 전체를 눌러도 모달도 안 뜨네」 — 새 창은 학생별만 그리게 막혀 있어 아무 일도 없었다)
  await q.click('#drClassBtn');
  await q.waitForSelector('#clsPage .cls-all tbody tr', { timeout: 3000 }).catch(() => {});
  check('새 창 — 작성 칸 「📘 반 전체」 를 누르면 우리 반 생기부(1학년 1반)가 열린다', (await txt(q, '.cls-ttl b')) === '1학년 1반 생기부');
  await q.click('#clsBack', { timeout: 3000 }).catch(() => {});
  await q.waitForFunction(() => document.querySelector('#stuOut .s-name')?.textContent === '최다온', null, { timeout: 3000 }).catch(() => {});
  check('— 「← 학생으로」 로 그 학생에게 돌아온다(작성 칸 열린 채)', (await txt(q, '#stuOut .s-name')) === '최다온' && await q.isVisible('#drT-ja'));
  check('— 본 창의 고른 반·학생은 덮지 않는다(따로 기억)', (await q.evaluate(() => localStorage.getItem('ynhs-sgb'))) === mainSt);
  // 다른 반 학생은 새 창에서 찾지도 열지도 못한다(선생님 확인 2026-10-28) — 보조자료 보기는 본 창 학생별에서
  await q.fill('#hakbun', '30205');
  await q.press('#hakbun', 'Enter');
  await q.waitForTimeout(150);
  check('— 다른 반 학번 + Enter 는 열지 않는다(「담임 반 학생만」 알림)', (await q.textContent('#stuOut .s-name')) === '최다온' && (await q.textContent('#toast')).includes('담임 반 학생만'));
  await q.fill('#hakbun', '나래');
  await q.press('#hakbun', 'Enter');
  await q.waitForTimeout(150);
  check('— 다른 반 이름으로 찾아도 안 열린다', (await q.textContent('#stuOut .s-name')) === '최다온' && (await q.textContent('#toast')).includes('담임 반 학생만'));
  await q.goto(ORIGIN + '/test/saenggibu.html?solo=1&k=3-2-5');
  await q.waitForFunction(() => (document.getElementById('body')?.textContent || '').includes('담임 반 학생만'));
  check('— 주소를 다른 반 학생(3-2-5)으로 바꿔도 내용이 안 나온다', !(await q.$('#stuOut .s-name')) && !(await q.textContent('#body')).includes('나래')
    && !(await q.evaluate(() => (window.__OPS__.r || []).some(r => r.startsWith('saenggibuDraft') && r.includes('/3-2-')))));
  check('오류 없음(단독 개인별 조회)', q.errors.length === 0, q.errors);
  await q.context().close();
}
// 3-8 보조자료 카드 「✓ 자율에 들어감」 — 「→ 자율」 로 붙였든, 복사해 붙여 넣고 고쳤든 알아본다. 이미 들어간 문안은 다시 붙이기 전에 한 번 알린다
// (선생님 질문 2026-10-29: 「→ 자율 로 넣지 않고 복사해서 붙여넣고 수정했어도 인식 가능?」)
{
  // 두 문장짜리 문안(지어낸) — 한 문장만 넣으면 「◐ 일부」
  const TWO_A = '학급 자치회의에서 규칙 만들기를 제안하여 의견을 모음.', TWO_B = '환경 정화 활동에서 분리배출 안내문을 만들어 게시함.';
  {
    const fTwo = await oneSheet('draft-two.xlsx', [['<자>교무(학급 자치)', [...readHead('학급 자치 활동'), [1, 1, 1, '김가람', `${TWO_A} ${TWO_B}`]]]]);
    const a = await openAs(ADMIN);
    await a.waitForSelector('#upBtn');
    await a.setInputFiles('#upFile', fTwo);
    await a.waitForSelector('#upGo');
    await a.click('#upGo');
    await a.waitForFunction(() => document.getElementById('upPanel').textContent.includes('올렸습니다'));
    await keep(a);
    await a.context().close();
  }
  const ROBOT = '로봇 코딩 캠프에 참여하여 센서 제어를 익힘.';
  const p = await openAs(KIM, { width: 1700 });
  await p.waitForSelector('#stus .stu');
  await p.click('#stus .stu[data-n="1"]');
  await p.waitForSelector('#drOpenBtn');
  await p.click('#drOpenBtn');
  await p.waitForSelector('#drT-ja', { state: 'visible' });
  const mark = t => p.evaluate(t => { const c = [...document.querySelectorAll('#stuOut .card[data-a]')].find(x => x.textContent.includes(t)), m = c?.querySelector('.used-mark');
    return m ? { t: m.hidden ? '' : m.textContent, cls: m.className, vis: !!m.offsetParent } : null; }, t);
  await p.waitForFunction(() => [...document.querySelectorAll('#stuOut .used-mark')].some(m => !m.hidden), null, { timeout: 3000 }).catch(() => {});
  const m1 = await mark('진로탐색 로봇공학 캠프');
  check('자율 칸에 붙여 둔 문안(로봇 캠프) — 카드에 「✓ 자율에 들어감」(초록)', m1?.t === '✓ 자율에 들어감' && m1.cls.includes('full') && m1.vis, m1);
  check('— 아직 안 넣은 문안(수학 강연 · 학급 자치)에는 없다', (await mark('수학 대중화 강연'))?.t === '' && (await mark('학급 자치 활동'))?.t === '');
  // 복사해 붙여 넣고 고친 것 — 한 문장만, 낱말을 바꿔서
  const ja0 = await p.inputValue('#drT-ja');
  await p.fill('#drT-ja', `${ja0} 학급 자치회의에서 규칙 만들기를 제안해 친구들 의견을 모음.`);
  await p.waitForFunction(() => { const c = [...document.querySelectorAll('#stuOut .card[data-a]')].find(x => x.textContent.includes('학급 자치 활동')); return !c.querySelector('.used-mark').hidden; }, null, { timeout: 3000 }).catch(() => {});
  const m2 = await mark('학급 자치 활동');
  check('복사해 붙여 넣고 고친 문장(두 문장 중 하나) — 「◐ 자율에 일부」(주황)', m2?.t === '◐ 자율에 일부' && m2.cls.includes('part'), m2);
  await p.fill('#drT-jin', '진로 고침 — 바로 넘김 수학 대중화 강연을 청취하고 수학의 쓸모를 정리함.');
  await p.waitForFunction(() => { const c = [...document.querySelectorAll('#stuOut .card[data-a]')].find(x => x.textContent.includes('수학 대중화 강연')); return !c.querySelector('.used-mark').hidden; }, null, { timeout: 3000 }).catch(() => {});
  check('— 고쳐서 진로 칸에 넣은 문안은 「✓ 진로에 들어감」(어느 칸이든 찾는다)', (await mark('수학 대중화 강연'))?.t === '✓ 진로에 들어감');
  // 이미 들어간 문안을 또 「→ 자율」 — 한 번은 알리고 붙이지 않는다, 한 번 더 누르면 붙인다
  const ja1 = await p.inputValue('#drT-ja');
  await p.click('#stuOut .card:has-text("진로탐색 로봇공학 캠프") [data-to="ja"]');
  await p.waitForTimeout(100);
  check('이미 자율에 들어간 문안을 또 「→ 자율」 — 「이미 자율에 들어간 문장입니다 — 한 번 더 누르면 붙입니다」, 붙이지 않는다',
    (await p.inputValue('#drT-ja')) === ja1 && (await p.textContent('#toast')) === '이미 자율에 들어간 문장입니다 — 한 번 더 누르면 붙입니다', await p.textContent('#toast'));
  await p.click('#stuOut .card:has-text("진로탐색 로봇공학 캠프") [data-to="ja"]');
  check('— 한 번 더 누르면 붙인다', (await p.inputValue('#drT-ja')) === `${ja1} ${ROBOT}`);
  // 다른 영역(자율)에 이미 들어간 기록을 「→ 진로」 — 한 기록은 한 영역에만(선생님 요청 2026-10-29): 한 번은 알리고 붙이지 않는다
  const j0 = await p.inputValue('#drT-jin');
  await p.click('#stuOut .card:has-text("진로탐색 로봇공학 캠프") [data-to="jin"]');
  await p.waitForTimeout(100);
  check('자율에 들어간 기록을 또 「→ 진로」 — 「이미 자율에 들어간 기록입니다 — 한 기록은 한 영역에만 씁니다…」, 붙이지 않는다',
    (await p.inputValue('#drT-jin')) === j0 && (await p.textContent('#toast')).startsWith('이미 자율에 들어간 기록입니다 — 한 기록은 한 영역에만 씁니다'), await p.textContent('#toast'));
  await p.click('#stuOut .card:has-text("진로탐색 로봇공학 캠프") [data-to="jin"]');
  await p.waitForFunction(() => { const c = [...document.querySelectorAll('#stuOut .card[data-a]')].find(x => x.textContent.includes('진로탐색 로봇공학 캠프'));
    return !!c?.querySelector('.used-mark.dup'); }, null, { timeout: 3000 }).catch(() => {});
  const md = await mark('진로탐색 로봇공학 캠프');
  check('— 한 번 더 누르면 붙이고, 카드에 「⚠ 자율·진로 두 곳에 들어감」(빨강)', (await p.inputValue('#drT-jin')) === `${j0} ${ROBOT}` && md?.t === '⚠ 자율·진로 두 곳에 들어감' && md.cls.includes('dup'), md);
  if (process.env.SGB_SHOTS) await shot(p, '#stuPanes', '17-used-marks');
  check('오류 없음(들어간 문안 표시)', p.errors.length === 0, p.errors);
  await p.context().close();
}
// 3-9 같은 학생을 두 곳에서 고칠 때 — 본 창 + 「↗ 새 창」, 담임 + 관리자(선생님 요청 2026-10-29: 덮어쓰기 막기).
// 남이 고친 칸은 바로 불러오고, 이 창에서도 고치던 칸이면 덮어쓰지 않고 고르게 한다(고르지 않은 쪽은 되돌리기 기록에)
{
  const REF = 'saenggibuDraft/1-1-2', HREF = 'saenggibuDraftHist/1-1-2';
  const p = await openAs(KIM, { width: 1700 });
  await p.waitForSelector('#stus .stu');
  await p.click('#stus .stu[data-n="2"]');
  await p.waitForSelector('#drOpenBtn');
  await p.click('#drOpenBtn');
  await p.waitForSelector('#drT-ja', { state: 'visible' });
  await p.waitForFunction(r => window.__fsSubs(r) === 1, REF, { timeout: 3000 }).catch(() => {});
  check('작성 칸을 띄우면 그 학생 문서를 지켜본다(하나만)', await p.evaluate(r => window.__fsSubs(r), REF) === 1);
  const remote = data => p.evaluate(([r, d]) => window.__fsRemote(r, { upd: new Date().toISOString(), ...d }), [REF, data]);
  const writes = () => p.evaluate(r => (window.__OPS__.w || []).filter(([, x]) => x === r).length, REF);
  const hist = k => p.evaluate(([r, k]) => (window.__FS__[r]?.[k] || []).map(x => x.t), [HREF, k]);
  const server = k => p.evaluate(([r, k]) => window.__FS__[r]?.[k], [REF, k]);
  // 이 창에서 고치던 칸이 아니면 — 바로 불러온다(쓰지 않는다)
  const CARD = '문안에 <b>태그</b> 가 섞임.';   // 최다온의 로봇 캠프 문안
  const w0 = await writes();
  await remote({ ja: '관리자가 쓴 자율. ' + CARD, by: ADMIN });
  await p.waitForFunction(() => document.getElementById('drT-ja').value.startsWith('관리자가 쓴 자율.'), null, { timeout: 3000 }).catch(() => {});
  const r1 = await p.evaluate(() => ({ v: document.getElementById('drT-ja').value, b: document.getElementById('drB-ja').textContent, saved: document.getElementById('drSaved').textContent }));
  const jaB = [...('관리자가 쓴 자율. ' + CARD)].reduce((n, ch) => n + (ch.charCodeAt(0) < 128 ? 1 : 3), 0);
  // 알림은 누가 썼든 「다른 창에서」 — 다른 선생님은 권한이 없고 관리자는 고치지 않는다(선생님 결정 2026-10-29)
  check('다른 곳에서 고치면 — 작성 칸에 바로, 바이트도, 「↻ 다른 창에서 수정된 내용을 불러왔습니다」(누가 썼는지는 안 씀)', r1.v === '관리자가 쓴 자율. ' + CARD
    && r1.b.startsWith(`${jaB} /`) && r1.saved.startsWith('↻ 다른 창에서 수정된 내용을 불러왔습니다') && !r1.saved.includes('관리자') && !r1.saved.includes('선생님'), r1);
  check('— 불러오기만 하고 다시 쓰지 않는다', (await writes()) === w0, [w0, await writes()]);
  check('— 카드 표시도 따라온다(그 문안이 들어 있으면 「✓ 자율에 들어감」)', await p.evaluate(() => { const c = [...document.querySelectorAll('#stuOut .card[data-a]')].find(x => x.textContent.includes('진로탐색 로봇공학 캠프'));
    return c.querySelector('.used-mark').textContent === '✓ 자율에 들어감'; }));
  await remote({ memo: '다른 창에서 쓴 메모', by: KIM });
  await p.waitForFunction(() => document.getElementById('drMemo').value === '다른 창에서 쓴 메모', null, { timeout: 3000 }).catch(() => {});
  check('같은 선생님의 다른 창(새 창)이 고치면 — 「↻ 다른 창에서 수정된 내용을 불러왔습니다」', (await p.inputValue('#drMemo')) === '다른 창에서 쓴 메모'
    && (await p.textContent('#drSaved')).includes('다른 창에서 수정된 내용을 불러왔습니다'));
  // 같은 칸을 이 창에서도 고치던 중 — 덮어쓰지 않고 고르게 한다
  await p.fill('#drT-ja', '이 창에서 고친 자율.');
  await remote({ ja: '관리자가 또 고친 자율.', by: ADMIN });
  await p.waitForSelector('#drC-ja', { timeout: 3000 }).catch(() => {});
  const cf = await p.evaluate(() => { const t = document.getElementById('drT-ja'), box = document.getElementById('drC-ja');
    return { ro: t.readOnly, v: t.value, box: !!box, above: !!box && box.nextElementSibling === t, h: box?.querySelector('.drp-conf-h')?.textContent || '',
      del: [...(box?.querySelectorAll('.drp-conf-diff del') || [])].map(d => d.textContent).join(''), ins: [...(box?.querySelectorAll('.drp-conf-diff ins') || [])].map(d => d.textContent).join(''),
      saved: document.getElementById('drSaved').textContent }; });
  check('같은 칸을 이 창에서도 고치던 중이면 — 덮어쓰지 않고 칸을 잠근 채 위에 「⚠ 다른 창에서 이 칸이 수정되었습니다.」(다른 곳 빨강/초록)', cf.box && cf.above && cf.ro && cf.v === '이 창에서 고친 자율.'
    && cf.h === '⚠ 다른 창에서 이 칸이 수정되었습니다.' && cf.del.includes('창에서') && cf.ins.includes('관리자가') && cf.saved.includes('다른 창에서 수정된 칸이 있습니다'), cf);
  await p.waitForTimeout(1200);   // 손을 멈추고 저장할 때(0.9초)가 지나도
  check('— 고르기 전에는 이 창 글을 저장하지 않는다(그 글이 그대로)', (await server('ja')) === '관리자가 또 고친 자율.', await server('ja'));
  await p.click('#stuOut .card:has-text("진로탐색 로봇공학 캠프") [data-to="ja"]');
  check('— 겹친 칸에는 「→ 자율」 로도 붙지 않는다(먼저 고르라고)', (await p.inputValue('#drT-ja')) === '이 창에서 고친 자율.' && (await p.textContent('#toast')).includes('먼저'));
  if (process.env.SGB_SHOTS) await shot(p, '#drPane .drp-area[data-k="ja"]', '18-conflict');
  await p.click('[data-conf-keep="ja"]', { timeout: 3000 }).catch(() => {});
  await p.waitForFunction(r => window.__FS__[r].ja === '이 창에서 고친 자율.', REF, { timeout: 3000 }).catch(() => {});
  check('「이 창 글로 저장」 — 이 창 글이 저장되고 칸이 풀린다, 그 글은 되돌리기 기록에', (await server('ja')) === '이 창에서 고친 자율.' && !(await p.$('#drC-ja'))
    && !(await p.$eval('#drT-ja', t => t.readOnly)) && (await hist('ja')).includes('관리자가 또 고친 자율.'), await hist('ja'));
  await p.fill('#drT-ja', '이 창 두 번째 글.');
  await remote({ ja: '관리자 세 번째 글.', by: ADMIN });
  await p.waitForSelector('#drC-ja', { timeout: 3000 }).catch(() => {});
  const w1 = await writes();
  await p.click('[data-conf-take="ja"]', { timeout: 3000 }).catch(() => {});
  await p.waitForFunction(() => !document.getElementById('drC-ja'), null, { timeout: 3000 }).catch(() => {});
  await p.waitForTimeout(1000);
  check('「그 글로 바꾸기」 — 그 글로 바뀌고(다시 쓰지 않는다), 이 창 글은 되돌리기 기록에', (await p.inputValue('#drT-ja')) === '관리자 세 번째 글.' && (await server('ja')) === '관리자 세 번째 글.'
    && (await writes()) === w1 && (await hist('ja')).includes('이 창 두 번째 글.') && !(await p.$eval('#drT-ja', t => t.readOnly)), await hist('ja'));
  // 메모(되돌리기 기록이 없는 칸)도 — 고르지 않은 글은 복사해 둔다
  await p.fill('#drMemo', '이 창 메모');
  await remote({ memo: '그 창 메모', by: KIM });
  await p.waitForSelector('#drC-memo', { timeout: 3000 }).catch(() => {});
  check('메모가 겹쳐도 같은 알림(다른 창에서)', (await txt(p, '#drC-memo .drp-conf-h')).includes('다른 창에서'));
  await p.click('[data-conf-keep="memo"]', { timeout: 3000 }).catch(() => {});
  await p.waitForFunction(r => window.__FS__[r].memo === '이 창 메모', REF, { timeout: 3000 }).catch(() => {});
  check('— 「이 창 글로 저장」, 그 글은 복사해 둔다', (await server('memo')) === '이 창 메모' && (await p.evaluate(() => window.__copied)) === '그 창 메모');
  // 이 창이 쓴 것은 다시 불러오지 않는다 · 이 창이 쓴 글을 남이 통째로 바꾸면 이 창 글은 기록에
  await p.fill('#drT-jin', '이 창에서 쓴 진로.');
  await p.waitForFunction(r => window.__FS__[r]?.jin === '이 창에서 쓴 진로.', REF, { timeout: 3000 }).catch(() => {});
  await p.waitForTimeout(100);
  check('이 창이 쓴 것은 「저장됨」(제 글을 「불러왔습니다」 하지 않는다)', (await p.textContent('#drSaved')).includes('저장됨') && (await p.inputValue('#drT-jin')) === '이 창에서 쓴 진로.');
  await remote({ jin: '관리자가 통째로 바꾼 진로.', by: ADMIN });
  await p.waitForFunction(h => (window.__FS__[h]?.jin || []).some(x => x.t === '이 창에서 쓴 진로.'), HREF, { timeout: 3000 }).catch(() => {});
  check('이 창이 쓴 글을 남이 통째로 바꾸면 — 불러오고, 이 창 글은 되돌리기 기록에(「이 창 글은 되돌리기에 남겼습니다」)', (await p.inputValue('#drT-jin')) === '관리자가 통째로 바꾼 진로.'
    && (await hist('jin')).includes('이 창에서 쓴 진로.') && (await p.textContent('#drSaved')).includes('되돌리기에 남겼습니다'), await p.textContent('#drSaved'));
  await p.fill('#drT-jin', '진로 첫 문장.');
  await p.waitForFunction(r => window.__FS__[r]?.jin === '진로 첫 문장.', REF, { timeout: 3000 }).catch(() => {});
  const nh = (await hist('jin')).length;
  await remote({ jin: '진로 첫 문장. 관리자가 덧붙임.', by: ADMIN });
  await p.waitForFunction(() => document.getElementById('drT-jin').value === '진로 첫 문장. 관리자가 덧붙임.', null, { timeout: 3000 }).catch(() => {});
  await p.waitForTimeout(150);
  check('— 덧붙인 것이면(이 창 글이 그대로 들어 있으면) 기록을 늘리지 않는다', (await p.inputValue('#drT-jin')) === '진로 첫 문장. 관리자가 덧붙임.' && (await hist('jin')).length === nh
    && !(await p.textContent('#drSaved')).includes('되돌리기'), [nh, await hist('jin')]);
  // 창을 떠나면 바로 저장 — 0.9초를 기다리는 사이 다른 창에서 같은 칸을 고치지 않게
  await p.fill('#drT-ja', '창을 떠나면 바로 저장.');
  await p.evaluate(() => window.dispatchEvent(new Event('blur')));
  await p.waitForTimeout(150);
  check('창을 떠나면(다른 창으로 옮기면) 0.9초를 기다리지 않고 바로 저장', (await server('ja')) === '창을 떠나면 바로 저장.', await server('ja'));
  // 고르지 않고 다음 학생으로 — 이 창 글은 기록에 남기고 서버 글은 그대로
  await p.fill('#drT-ja', '고르지 않고 넘긴 글.');
  await remote({ ja: '그사이 바뀐 글.', by: ADMIN });
  await p.waitForSelector('#drC-ja', { timeout: 3000 }).catch(() => {});
  await p.click('#drNext');
  await p.waitForFunction(() => (document.querySelector('#drPane .drp-who')?.textContent || '').includes('정하늘'));
  await p.waitForFunction(h => (window.__FS__[h]?.ja || []).some(x => x.t === '고르지 않고 넘긴 글.'), HREF, { timeout: 3000 }).catch(() => {});
  check('고르지 않고 다음 학생으로 넘기면 — 이 창 글은 되돌리기 기록에, 서버 글은 그대로', (await server('ja')) === '그사이 바뀐 글.' && (await hist('ja')).includes('고르지 않고 넘긴 글.'), await hist('ja'));
  await p.waitForFunction(() => window.__fsSubs('saenggibuDraft/1-1-3') === 1, null, { timeout: 3000 }).catch(() => {});
  check('— 지켜보기도 다음 학생으로(앞 학생은 그친다)', await p.evaluate(r => window.__fsSubs(r) === 0 && window.__fsSubs('saenggibuDraft/1-1-3') === 1, REF));
  await p.click('#drClose');
  await p.waitForFunction(() => window.__fsSubs('saenggibuDraft/1-1-3') === 0, null, { timeout: 3000 }).catch(() => {});
  check('작성 칸을 닫으면 지켜보기도 그친다', await p.evaluate(() => window.__fsSubs('saenggibuDraft/1-1-3')) === 0);
  check('오류 없음(두 곳에서 고칠 때)', p.errors.length === 0, p.errors);
  await p.context().close();
}
// 본 창 + 「↗ 새 창」 을 실제로 — 같은 브라우저의 두 창이 Firestore 를 나눠 쓴다(가짜 Firestore 를 창끼리 이어서)
{
  const JIN1 = '새 창에서 쓴 진로.', JIN2 = '새 창에서 쓴 진로. 본 창에서 덧붙임.';
  const p = await openAs(KIM, { width: 1400, share: true });
  await p.waitForSelector('#stus .stu');
  await p.click('#stus .stu[data-n="3"]');
  await p.waitForSelector('#drOpenBtn');
  await p.click('#drOpenBtn');
  await p.waitForSelector('#drT-jin', { state: 'visible' });
  const [pop] = await Promise.all([p.context().waitForEvent('page'), p.click('#soloBtn')]);
  const popErr = []; pop.on('pageerror', e => popErr.push(e.message));
  await pop.waitForSelector('#drOpenBtn');
  if (!(await pop.isVisible('#drT-jin'))) await pop.click('#drOpenBtn');
  await pop.waitForSelector('#drT-jin', { state: 'visible' });
  await pop.fill('#drT-jin', JIN1);
  await p.waitForFunction(t => document.getElementById('drT-jin').value === t, JIN1, { timeout: 4000 }).catch(() => {});
  check('본 창 + 「↗ 새 창」 — 새 창에서 쓰면 본 창 작성 칸에 바로(본 창은 손대지 않아도)', (await p.inputValue('#drT-jin')) === JIN1 && (await p.textContent('#drSaved')).includes('다른 창에서'));
  await p.fill('#drT-jin', JIN2);
  await pop.waitForFunction(t => document.getElementById('drT-jin').value === t, JIN2, { timeout: 4000 }).catch(() => {});
  check('— 본 창에서 이어 쓰면 새 창에도(낡은 글에 덮어쓰지 않는다)', (await pop.inputValue('#drT-jin')) === JIN2 && (await pop.textContent('#drSaved')).includes('다른 창에서'));
  check('— 두 창이 같은 글, 새 창 글은 덧붙인 글에 그대로 들어 있어 「되돌리기에 남겼습니다」 가 없다', (await p.evaluate(() => window.__FS__['saenggibuDraft/1-1-3']?.jin)) === JIN2
    && (await pop.evaluate(() => window.__FS__['saenggibuDraft/1-1-3']?.jin)) === JIN2 && !(await pop.textContent('#drSaved')).includes('되돌리기'));
  check('오류 없음(본 창 + 새 창)', p.errors.length === 0 && popErr.length === 0, [p.errors, popErr]);
  await p.context().close();
}
// ── 사용설명서 · 전체화면 단추(선생님 요청 2026-10-29) ── 앱 안에서는 앱에 알리고(모달 · 앱 머리를 덮는 전체화면), 단독 창은 새 탭 · 브라우저 전체화면
console.log('\n[사용설명서 · 전체화면 단추]');
{
  // 지금 앱(대답하는 바깥 창) — 설명서는 앱 모달, 전체화면은 앱이 알려 주는 상태대로 단추가 바뀐다
  const p = await openAs(KIM, { framed: 'app' });
  const fr = await (await p.waitForSelector('#f')).contentFrame();
  await fr.waitForSelector('#stus .stu', { timeout: 8000 }).catch(() => {});
  const vis = sel => fr.evaluate(s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; }, sel);
  check('「📖 사용설명서」 는 검색창 바로 왼쪽, 「⛶ 전체화면」 은 위쪽 줄 오른쪽 끝', await vis('#manBtn') && await vis('.top .top-tools #fullBtn')
    && await fr.evaluate(() => document.getElementById('hakbun').previousElementSibling?.id === 'manBtn')
    && (await fr.textContent('#manBtn')).includes('사용설명서') && (await fr.textContent('#fullBtn')).includes('전체화면'));
  const spy = f => f.evaluate(() => { window.__opened = []; window.open = (u, t) => { window.__opened.push([u, t]); return null; }; });
  await p.waitForFunction(() => window.__got.some(m => m?.type === 'sgb-ready'), null, { timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(100);
  const toastOf = f => f.evaluate(() => document.getElementById('toast').classList.contains('on') ? document.getElementById('toast').textContent : '');
  const fullOf = () => fr.evaluate(() => { const b = document.getElementById('fullBtn'); return { pressed: b.getAttribute('aria-pressed'), t: b.textContent, bg: getComputedStyle(b).backgroundColor }; });
  await spy(fr);
  await fr.click('#manBtn');
  await fr.click('#fullBtn');
  await p.waitForTimeout(150);
  const got = await p.evaluate(() => window.__got.filter(m => /^sgb-(manual|full)$/.test(m?.type)));
  check('— 앱 안: 담임은 사용설명서를 담임 탭으로 열어 달라고, 전체화면은 켜 달라고 앱에 알린다', JSON.stringify(got) === JSON.stringify([{ type: 'sgb-manual', tab: 'write' }, { type: 'sgb-full', on: true }]), got);
  const on = await fullOf();
  check('— 앱이 전체화면이라고 알려 주면 단추가 「원래 크기」(파랗게)', on.pressed === 'true' && on.t.includes('원래 크기') && on.bg !== 'rgba(0, 0, 0, 0)' && on.bg !== 'rgb(255, 255, 255)', on);
  await fr.press('body', 'Escape');
  await p.waitForTimeout(150);
  await fr.click('#fullBtn');
  await p.waitForTimeout(100);
  await fr.click('#fullBtn');
  await p.waitForTimeout(700);
  const seq = await p.evaluate(() => window.__got.filter(m => m?.type === 'sgb-full').map(m => m.on).join());
  check('— Esc 나 다시 누르면 끄라고 알리고, 단추도 「전체화면」 으로 돌아온다', seq === 'true,false,true,false' && (await fullOf()).pressed === 'false', seq);
  const quiet = await fr.evaluate(() => window.__opened);
  check('— 앱이 알아들으면 새 탭도 「새로고침」 안내도 없다(설명서는 앱 모달 하나만)', quiet.length === 0 && !(await toastOf(fr)).includes('새로고침'), [quiet, await toastOf(fr)]);
  check('— 오류 없음', !p.errors.length, p.errors);
  await p.context().close();
  // 예전 앱(대답 없는 바깥 창) — 배포 뒤에도 앱을 켜 둔 채 쓰면 앱만 예전 판이고 이 화면은 새로 뜬다(선생님 「전체화면 안되네」 2026-10-29)
  const o = await openAs(KIM, { framed: true });
  const fo = await (await o.waitForSelector('#f')).contentFrame();
  await fo.waitForSelector('#stus .stu', { timeout: 8000 }).catch(() => {});
  await spy(fo);
  await fo.click('#fullBtn');
  await o.waitForTimeout(700);
  const old = await toastOf(fo);
  check('예전 앱이면 ⛶ 를 눌렀을 때 「앱을 새로고침해 주세요」 — 조용히 안 되는 일이 없게', old.includes('새로고침'), old);
  await fo.click('#manBtn');
  await o.waitForTimeout(700);
  const oo = await fo.evaluate(() => window.__opened);
  check('— 📖 사용설명서는 새 탭으로 연다(담임 탭)', oo.length === 1 && oo[0][0] === 'saenggibu-manual.html#write' && oo[0][1] === '_blank', oo);
  check('— 오류 없음', !o.errors.length, o.errors);
  await o.context().close();
  // 폰(손가락 화면)은 보기만 — 올리기·양식 받기·엑셀로 받기·관리 단추를 감춘다(선생님 2026-10-29). 좁은 PC 창은 그대로
  for (const [mobile, width, want] of [[true, 390, 'none'], [false, 860, 'flex']]) {
    const m = await openAs(ADMIN, { width, mobile });
    await m.waitForSelector('#upBtn', { state: 'attached' });
    await m.waitForTimeout(500);
    const d = await m.evaluate(() => getComputedStyle(document.querySelector('.top .admin')).display);
    check(mobile ? '폰(390, 손가락) — 📤 엑셀 올리기 · 📄 양식 받기 · 📥 엑셀로 받기 · ⚙ 관리 단추가 안 보인다' : '— 좁은 PC 창(860, 마우스)에서는 그대로 보인다', d === want, d);
    await m.context().close();
  }
  // 담임이 아닌 선생님(부서·교과 — 지어낸 계정)은 부서·교과 탭으로
  const q = await openAs('dept@yeungnam.hs.kr', { framed: 'app' });
  const fq = await (await q.waitForSelector('#f')).contentFrame();
  await fq.waitForSelector('#manBtn');
  await fq.waitForTimeout(600);
  await fq.click('#manBtn');
  await q.waitForTimeout(150);
  const gq = await q.evaluate(() => window.__got.filter(m => m?.type === 'sgb-manual'));
  check('— 담임이 아니면 부서·교과 탭으로', gq.length === 1 && gq[0].tab === 'upload', gq);
  await q.context().close();
  // 단독으로 연 창(앱 밖) — 설명서는 새 탭, 전체화면 단추는 없다(F11 이 아니라 앱 머리·메뉴를 덮는 것이라서)
  const r = await openAs(KIM);
  await r.waitForSelector('#manBtn');
  await r.evaluate(() => { window.__opened = []; window.open = (u, t) => { window.__opened.push([u, t]); return null; }; });
  await r.waitForTimeout(400);
  await r.click('#manBtn');
  const so = await r.evaluate(() => ({ o: window.__opened, full: getComputedStyle(document.getElementById('fullBtn')).display }));
  check('— 단독 창: 설명서는 새 탭(saenggibu-manual.html#write), 전체화면 단추는 없다', so.o.length === 1 && so.o[0][0] === 'saenggibu-manual.html#write' && so.o[0][1] === '_blank' && so.full === 'none', so);
  await r.context().close();
}

// ── 글자 크기(선생님 요청 2026-10-29) ── 학생 이름 옆 「가− 가+」 는 조회창(보기 화면), 행특 가리기 옆 「가− 가+」 는 작성창(쓰는 칸). 이 기기에 남는다
console.log('\n[글자 크기]');
{
  const p = await openAs(KIM);
  await p.waitForSelector('#stus .stu');
  await p.click('#stus .stu[data-n="1"]');
  await p.waitForSelector('#stuOut .card .body');
  const V = '#stuOut .s-btns .fs-ctl[data-fs="v"]', D = '#drPane .fs-ctl[data-fs="d"]';
  const look = () => p.evaluate(([V, D]) => { const sh = document.querySelector('#stuOut .sheet'), bd = document.querySelector('#stuOut .card .body'), t = document.getElementById('drT-ja');
    const n = sel => { const b = document.querySelector(sel + ' .fs-n'); return b ? (b.hidden ? '' : b.textContent) : null; };
    return { zoom: sh && getComputedStyle(sh).zoom, h: bd && Math.round(bd.getBoundingClientRect().height), fs: t && getComputedStyle(t).fontSize, th: t && t.offsetHeight, tsh: t && t.scrollHeight,
      nv: n(V), nd: n(D) }; }, [V, D]);
  check('학생 이름 옆(기재 문안 전체 복사가 있던 자리)에 조회창 「가− 가+」', !!(await p.$(`${V} [data-fs-d="-1"]`)) && (await p.textContent(V)).includes('가−') && (await p.textContent(V)).includes('가+'));
  const m0 = await look();
  await p.click(`${V} [data-fs-d="1"]`);
  await p.click(`${V} [data-fs-d="1"]`);
  const m1 = await look();
  check('— 가+ 두 번: 보기 화면이 130%(카드 글자째 커짐), 가운데에 「130%」', m0.zoom === '1' && m0.nv === '' && m1.zoom === '1.3' && m1.h > m0.h * 1.2 && m1.nv === '130%', [m0, m1]);
  await p.click('#drOpenBtn');
  await p.waitForSelector('#drT-ja', { state: 'visible' });
  check('작성 칸의 「행특 가리기」 바로 옆에 작성창 「가− 가+」', await p.evaluate(D => { const c = document.querySelector(D); return !!c && c.previousElementSibling?.classList.contains('drp-sw')
    && c.previousElementSibling.textContent.includes('행특 가리기'); }, D));
  await p.fill('#drT-ja', '학급 자치회의에서 함께 쓰는 교실 규칙을 제안하고 친구들의 의견을 모아 실천 방안을 정리함. '.repeat(5).trim());   // 칸이 최소 높이를 넘게
  await p.waitForTimeout(150);
  const d0 = await look();
  await p.click(`${D} [data-fs-d="1"]`);
  await p.click(`${D} [data-fs-d="1"]`);
  const d1 = await look();
  check('— 가+ 두 번: 쓰는 글자 14.5px → 18.85px(130%), 칸 높이도 글에 맞춰 늘어남(잘리지 않음) · 조회창은 그대로', d0.fs === '14.5px' && d1.fs === '18.85px'
    && d1.th > d0.th && d1.th >= d1.tsh && d1.zoom === '1.3' && d1.nd === '130%', [d0, d1]);
  await p.evaluate(([V, D]) => { for (let i = 0; i < 6; i++) document.querySelector(`${D} [data-fs-d="1"]`).click();
    for (let i = 0; i < 6; i++) document.querySelector(`${V} [data-fs-d="-1"]`).click(); }, [V, D]);
  const ends = await p.evaluate(([V, D]) => ({ nd: document.querySelector(`${D} .fs-n`).textContent, up: document.querySelector(`${D} [data-fs-d="1"]`).disabled,
    nv: document.querySelector(`${V} .fs-n`).textContent, down: document.querySelector(`${V} [data-fs-d="-1"]`).disabled }), [V, D]);
  check('— 끝(170% · 85%)에서는 더 가는 단추가 꺼진다', ends.nd === '170%' && ends.up && ends.nv === '85%' && ends.down, ends);
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('ynhs-sgb-fs') || '{}'));
  await p.reload();
  await skipHome(p);                              // 다시 열면 안내판 → 「이어서 보기」
  await p.waitForSelector(V, { state: 'attached', timeout: 8000 }).catch(() => {});
  const after = await p.evaluate(() => ({ v: getComputedStyle(document.documentElement).getPropertyValue('--fs-view').trim(), d: getComputedStyle(document.documentElement).getPropertyValue('--fs-draft').trim() }));
  check('— 이 기기에 남아 다시 열어도 그대로', saved.v === 0.85 && saved.d === 1.7 && after.v === '0.85' && after.d === '1.7', [saved, after]);
  await p.waitForSelector(D, { state: 'attached', timeout: 8000 }).catch(() => {});
  await p.click(`${V} .fs-n`).catch(() => {});
  await p.click(`${D} .fs-n`).catch(() => {});
  const reset = await p.evaluate(() => ({ v: getComputedStyle(document.documentElement).getPropertyValue('--fs-view').trim(), d: getComputedStyle(document.documentElement).getPropertyValue('--fs-draft').trim() }));
  check('— 가운데 숫자를 누르면 처음 크기(100%)로', reset.v === '1' && reset.d === '1', reset);
  check('위쪽 줄에는 글자 크기 단추가 없다(자리를 덜 먹게)', !(await p.$('.top #fsDl')) && !(await p.$('.top .fs-ctl')));
  await p.goto(ORIGIN + '/test/saenggibu.html?solo=1&k=1-1-1');
  await p.waitForSelector('#stuOut .s-btns .fs-ctl', { timeout: 8000 }).catch(() => {});
  check('— 새 창에도 학생 이름 옆 「가− 가+」', !!(await p.$('#stuOut .s-btns .fs-ctl[data-fs="v"]')));
  check('— 오류 없음', !p.errors.length, p.errors);
  await p.context().close();
}

// ── 기재요령 점검(선생님 요청 2026-10-30) ── 작성 칸 바이트 옆 「⚠ N」(가장 높은 단계 색), 누르면 칸 아래 목록 —
// 「그 자리로」 · 「괜찮음」(이 기기에 기억) · 🔵 「고치기」. 우리 반 생기부 한눈에 「점검」 칸. 규칙 자체는 sgb-check.test.mjs 가 본다
console.log('\n[기재요령 점검]');
{
  const p = await openAs(KIM, { width: 1440 });
  await p.waitForSelector('#stus .stu');
  await p.click('#stus .stu[data-n="1"]');
  await p.waitForSelector('#drOpenBtn');
  await p.click('#drOpenBtn');
  await p.waitForSelector('#drT-jin', { state: 'visible' });
  // 목록은 누르지 않아도 칸 바로 아래에 늘 보인다(선생님 2026-10-30 「경고 버튼으로 보이게 말고 걍 계속 띄워 주면」 — 처음엔 ⚠ N 을 눌러야 펼쳤다)
  const boxOf = f => p.evaluate(f => { const b = document.getElementById('drCkP-' + f);
    return { hidden: !b || b.hidden, cls: b?.className || '', n: b ? b.querySelectorAll('.ck-row').length : 0, head: b?.querySelector('.ck-head')?.textContent.replace(/\s+/g, ' ').trim() || '' }; }, f);
  check('처음(걸린 것 없는 칸)에는 점검 목록도 ⚠ 단추도 없다', (await boxOf('haeng')).hidden && await p.$eval('#drCk-haeng', c => c.hidden));
  const TXT = '전국 과학 탐구 대회에서 금상을 수상함. 유튜브 영상을 참고하여  발표함.의사인 아버지를 보며 진로를 고민함';
  await p.fill('#drT-jin', TXT);
  await p.waitForFunction(() => document.getElementById('drCkP-jin').classList.contains('r'), null, { timeout: 3000 }).catch(() => {});   // 0.3초 뒤 새 글로
  const c1 = await boxOf('jin');
  const chip = () => p.evaluate(() => { const c = document.getElementById('drCk-jin'); return { t: c.textContent, cls: c.className, pressed: c.getAttribute('aria-pressed'), hidden: c.hidden }; });
  const k1 = await chip();
  check('쓰는 대로 칸 바로 아래에 점검 목록이 뜬다(누르지 않아도) — 가장 높은 단계 색(🔴 빨강), 머리에 단계별 수, 바이트 옆 ⚠ 에 건수', !c1.hidden && c1.cls.split(' ').includes('r') && c1.n > 0
    && /^기재요령 점검\s?🔴 3 · 🟠 1 · 🔵 \d/.test(c1.head) && !k1.hidden && k1.t === `⚠ ${c1.n}` && k1.cls.split(' ').includes('r'), [c1, k1]);
  check('— 쓰는 중(커서가 그 칸)에는 끝 마침표를 묻지 않는다', await p.evaluate(() => { const t = document.getElementById('drT-jin');
    return document.activeElement === t && (t._ck || []).length > 0 && !(t._ck || []).some(h => h.cat === '마침표'); }));
  await p.click('#drSaved');                     // 칸을 벗어나면 끝 마침표까지
  await p.waitForFunction(() => (document.getElementById('drT-jin')._ck || []).some(h => h.cat === '마침표'), null, { timeout: 3000 }).catch(() => {});
  await p.waitForTimeout(100);
  const rows = await p.$$eval('#drCkP-jin .ck-row', rs => rs.map(r => ({ lv: r.dataset.lv, t: r.innerText.replace(/\s+/g, ' ') })));
  const inRows = re => rows.some(r => re.test(r.t));
  check('목록 — 교외 대회 · 대회 수상 · 부모 직업(🔴) · 상호명과 바꿔 쓸 말(🟠) · 띄어쓰기(🔵) · 끝 마침표(칸을 벗어나면)',
    inRows(/전국 과학 탐구 대회.*교외 대회/) && inRows(/금상을 수상.*대회 수상/) && inRows(/의사인 아버지.*부모·친인척 직업/)
    && inRows(/유튜브.*상호명.*바꿔 쓰기: 동영상 공유 플랫폼/) && inRows(/두 칸 이상 띄어 씀/) && inRows(/끝에 마침표가 없음/)
    && rows.filter(r => r.lv === 'r').length === 3, rows);
  // 그 자리로 — 글 상자에서 그 부분을 고른다
  await p.click('#drCkP-jin [data-ckgo="jin"][data-i="0"]');
  const sel = await p.evaluate(() => { const t = document.getElementById('drT-jin'); return [document.activeElement === t, t.value.slice(t.selectionStart, t.selectionEnd)]; });
  check('「그 자리로」 — 글 상자에서 그 부분(「전국 과학 탐구 대회」)을 고른다', sel[0] && sel[1] === '전국 과학 탐구 대회', sel);
  // 괜찮음 — 그 학생 그 칸의 그 말은 다시 안 건다(이 기기)
  const iYT = rows.findIndex(r => /유튜브/.test(r.t));
  await p.click(`#drCkP-jin [data-ckok="jin"][data-i="${iYT}"]`);
  await p.waitForTimeout(150);
  const afterOk = await p.$$eval('#drCkP-jin .ck-row', rs => rs.map(r => r.innerText));
  check('「괜찮음」 — 그 줄이 빠지고 이 기기에 남는다', !afterOk.some(t => /유튜브/.test(t)) && afterOk.length === rows.length - 1
    && Object.keys(await p.evaluate(() => JSON.parse(localStorage.getItem('ynhs-sgb-ckok') || '{}'))).some(k => k === '1-1-1|jin|상호명|유튜브'), afterOk);
  // ⚠ 단추 — 「괜찮음」 한 것을 다시 본다(선생님 2026-10-30 「괜찮음 누른 건 안 보여도 될 듯 · 다시 경고 버튼 누르면 보이는 걸로」), 「다시 걸기」 로 되돌린다
  const k2 = await chip();
  check('— 바이트 옆 ⚠ 단추에 「⚠ N · 괜찮음 1」(괜찮음 한 것은 목록에 안 보임)', k2.t === `⚠ ${rows.length - 1} · 괜찮음 1` && k2.pressed === 'false', k2);
  await p.click('#drCk-jin');
  const shown = await p.evaluate(() => ({ sep: document.querySelector('#drCkP-jin .ck-oksep')?.textContent, ok: [...document.querySelectorAll('#drCkP-jin .ck-row.is-ok')].map(r => r.innerText.replace(/\s+/g, ' ')),
    undo: !!document.querySelector('#drCkP-jin .ck-row.is-ok [data-ckundo]'), okBtn: !!document.querySelector('#drCkP-jin .ck-row.is-ok [data-ckok]') }));
  check('⚠ 단추를 누르면 「괜찮음 한 것 1」 아래에 흐리게 다시 보인다 — 「다시 걸기」 단추', shown.sep === '괜찮음 한 것 1' && shown.ok.length === 1 && /유튜브/.test(shown.ok[0])
    && shown.undo && !shown.okBtn && (await chip()).pressed === 'true', shown);
  await p.click('#drCkP-jin .ck-row.is-ok [data-ckundo]');
  const re = await p.evaluate(() => ({ act: [...document.querySelectorAll('#drCkP-jin .ck-row:not(.is-ok)')].map(r => r.innerText), ok: document.querySelectorAll('#drCkP-jin .ck-row.is-ok').length,
    mem: Object.keys(JSON.parse(localStorage.getItem('ynhs-sgb-ckok') || '{}')) }));
  check('— 「다시 걸기」 → 다시 걸린다(이 기기 기억에서도 빠짐)', re.act.some(t => /유튜브/.test(t)) && !re.ok && !re.mem.includes('1-1-1|jin|상호명|유튜브') && (await chip()).t === `⚠ ${rows.length}`, re);
  await p.click(`#drCkP-jin [data-ckok="jin"][data-i="${re.act.findIndex(t => /유튜브/.test(t))}"]`);   // 다시 괜찮음
  check('— 괜찮음을 다시 누르면 보이는 채로 흐리게 아래로', (await p.$$('#drCkP-jin .ck-row.is-ok')).length === 1);
  await p.click('#drCk-jin');
  check('— ⚠ 단추를 다시 누르면 감춘다', !(await p.$('#drCkP-jin .ck-row.is-ok')) && (await chip()).pressed === 'false' && (await chip()).t === `⚠ ${rows.length - 1} · 괜찮음 1`);
  // 모두 고치기 — 두 칸 띄어쓰기 · 마침표 뒤 · 끝 마침표
  await p.click('#drCkP-jin [data-ckfixall="jin"]');
  await p.waitForTimeout(1300);                // 저장(0.9초)까지
  const fixed = await p.inputValue('#drT-jin');
  check('「🔵 모두 고치기」 — 두 칸 → 한 칸, 마침표 뒤 띄움, 끝에 마침표', fixed === '전국 과학 탐구 대회에서 금상을 수상함. 유튜브 영상을 참고하여 발표함. 의사인 아버지를 보며 진로를 고민함.', fixed);
  check('— 쓰는 것과 똑같이 저장된다', (await p.evaluate(() => window.__FS__['saenggibuDraft/1-1-1']?.jin)) === fixed);
  check('— 🔵 는 다 빠지고 🔴 만 남는다', (await p.$$eval('#drCkP-jin .ck-row', rs => rs.map(r => r.dataset.lv))).every(l => l === 'r'));
  // 다른 학생으로 갔다 와도 괜찮음은 그대로(작성 칸을 새로 그린다 — 검사 틀은 새로고침하면 저장소를 처음으로 되돌려서 이렇게 본다)
  await p.click('#drNext');
  await p.waitForFunction(() => document.getElementById('drPrev') && !document.getElementById('drPrev').disabled, null, { timeout: 5000 }).catch(() => {});
  await p.click('#drPrev');
  await p.waitForFunction(() => document.getElementById('drT-jin')?.value.startsWith('전국 과학'), null, { timeout: 5000 }).catch(() => {});
  await p.waitForTimeout(150);
  const back = await p.evaluate(() => ({ ts: (document.getElementById('drT-jin')?._ck || []).map(h => h.t), rows: document.querySelectorAll('#drCkP-jin .ck-row').length,
    open: !document.getElementById('drCkP-jin')?.hidden, chip: document.getElementById('drCk-jin')?.textContent }));
  check('다른 학생으로 갔다 와도 「괜찮음」 한 말은 걸리지 않는다(🔴 3 만, 목록은 그대로 펼쳐져 있다)', back.ts.length === 3 && back.ts.every(t => t !== '유튜브') && back.rows === 3 && back.open
    && back.chip === '⚠ 3 · 괜찮음 1', back);
  // 우리 반 생기부 한눈에 — 점검 칸
  await p.click('#drClassBtn');
  await p.waitForSelector('.cls-all', { timeout: 5000 }).catch(() => {});
  const cls = await p.evaluate(() => { const th = [...document.querySelectorAll('.cls-all thead th')].map(x => x.textContent), tr = document.querySelector('.cls-all tbody tr');
    return { th, ck: tr?.querySelector('td.ck')?.textContent.trim(), title: tr?.querySelector('td.ck')?.title, foot: document.querySelector('.cls-all tfoot')?.textContent }; });
  check('「우리 반 생기부 → 한눈에」 에 「점검」 칸 — 1번 학생 🔴 3, 무엇에 걸렸는지는 마우스를 올리면, 아래 줄에 걸린 학생 수', cls.th.includes('점검') && cls.ck === '🔴 3'
    && /교외 대회/.test(cls.title) && /걸림 1명/.test(cls.foot), cls);
  await p.click('#clsPage .nm [data-n="1"]');
  await p.waitForSelector('#drT-jin', { state: 'visible', timeout: 8000 }).catch(() => {});
  // 마침표 — 문장 사이 빠진 것은 쓰는 중에도, 글 끝은 커서가 끝에 있을 때만 미룬다(선생님 「마침표는 제대로 인식 못하는 듯」 2026-10-30)
  await p.fill('#drT-jin', '성실하게 참여함 친구들과 협력함');
  await p.waitForFunction(() => (document.getElementById('drT-jin')._ck || []).some(h => h.cat === '마침표'), null, { timeout: 3000 }).catch(() => {});
  const dots = () => p.evaluate(() => (document.getElementById('drT-jin')._ck || []).filter(h => h.cat === '마침표').map(h => h.t || '(끝)'));
  const typing = await dots();
  check('마침표 — 쓰는 중(커서가 끝)에도 문장 사이 빠진 마침표는 보인다(「참여함」), 글 끝은 아직 묻지 않는다', JSON.stringify(typing) === '["참여함"]', typing);
  // 칸 밖(저장 상태 글)을 눌러 벗어난다 — el.blur() 로는 이 검사 브라우저에서 focusout 이 안 난다(실제 누름처럼)
  await p.click('#drSaved');
  await p.waitForTimeout(500);
  const left = await dots();
  check('— 칸을 벗어나면 글 끝 마침표도(focusout — onfocusout 속성은 Chromium 에 없어 안 불렸다)', JSON.stringify(left) === '["참여함","(끝)"]', left);
  check('— 🔵 줄에도 「괜찮음」(잘못 걸린 마침표를 넘길 수 있게)', (await p.$$('#drCkP-jin .ck-row[data-lv="b"] [data-ckok]')).length === 2);
  await p.click('#drCkP-jin [data-ckfixall="jin"]');
  await p.waitForTimeout(300);
  check('— 「모두 고치기」 → 「성실하게 참여함. 친구들과 협력함.」', (await p.inputValue('#drT-jin')) === '성실하게 참여함. 친구들과 협력함.', await p.inputValue('#drT-jin'));
  // 깨끗한 글이면 ⚠ 가 사라진다
  await p.fill('#drT-jin', '진로 탐색 주간에 관심 분야의 직업을 조사하고 필요한 역량을 정리함.');
  await p.waitForFunction(() => document.getElementById('drCkP-jin').hidden, null, { timeout: 3000 }).catch(() => {});
  check('걸린 것이 없어지면 목록도 ⚠ 단추도 사라진다', (await boxOf('jin')).hidden && (await chip()).hidden);
  check('— 오류 없음', !p.errors.length, p.errors);
  await p.context().close();
}

// ── 인쇄 — 참여한 활동(선생님 요청 2026-10-30) ── 기재안 인쇄에 그 학생이 참여한 활동을, 기재안에 들어간 것(✓)과 아직인 것(□, 굵게)을 다르게.
// 봉사활동은 판정 없이 따로 — 학생 화면의 「봉사활동 누가기록」 표를 여덟 칸 그대로, 진로 다음에(확인용 — 선생님 「봉사활동은 내용 다 넣으면 좋겠다 · 정확하게는 이 내용」)
console.log('\n[인쇄 — 참여한 활동]');
{
  const p = await openAs(KIM, { width: 1440 });
  await p.waitForSelector('#stus .stu');
  await p.click('#stus .stu[data-n="1"]');
  await p.waitForSelector('#drOpenBtn');
  await p.click('#drOpenBtn');
  await p.waitForSelector('#drT-jin', { state: 'visible' });
  const robot = await p.evaluate(() => [...document.querySelectorAll('#stuOut .card[data-a]')].find(c => /로봇/.test(c.textContent))?.dataset.b || '');
  await p.fill('#drT-jin', robot);                                   // 로봇 문안을 진로에 그대로
  for (const f of ['ja', 'gae', 'haeng']) if (await p.$('#drT-' + f)) await p.fill('#drT-' + f, '관련 없는 다른 글을 씀.');
  await p.waitForTimeout(1200);
  await p.evaluate(() => { window.__printed = []; window.print = () => window.__printed.push(document.getElementById('printArea').innerHTML); });
  await p.click('#drPrint summary');
  await p.click('#drPrint [data-pr="one"]');
  await p.waitForFunction(() => (window.__printed || []).length === 1, null, { timeout: 5000 }).catch(() => {});
  const pr = await p.evaluate(() => { const box = document.createElement('div'); box.innerHTML = window.__printed.at(-1) || '';
    const li = [...box.querySelectorAll('.pr-acts .pr-al li')].map(x => ({ st: x.className, mark: x.querySelector('i')?.textContent, nm: x.querySelector('.pr-an')?.textContent, where: x.querySelector('.pr-aw')?.textContent }));
    const cells = tr => [...tr.children].map(c => c.textContent.trim());
    return { li, sum: box.querySelector('.pr-acts .pr-ash span')?.textContent, legend: box.querySelector('.pr-legend')?.textContent || '', first: box.querySelector('.pr-frame > tbody > tr')?.className,
      heads: [...box.querySelectorAll('.pr-sec .pr-sh b')].map(b => b.textContent.trim()), txt: box.textContent,
      vol: { rows: [...box.querySelectorAll('.pr-vol .pr-vt tr')].map(cells), sum: box.querySelector('.pr-vol .pr-ash span')?.textContent,
        before: box.querySelector('.pr-vol')?.previousElementSibling?.dataset.k, order: [...box.querySelectorAll('.pr-frame > tbody > tr')].map(tr => tr.dataset.k || tr.className) } }; });
  // 학생 화면의 봉사활동 누가기록 표(머리 줄 + 줄마다 여덟 칸)
  const screenVol = await p.evaluate(() => [...document.querySelectorAll('#stuOut .card.vol table.neis tr')].map(tr => [...tr.children].map(c => c.textContent.trim())));
  check('기재안 인쇄 맨 위(이름 아래 첫 칸)에 「참여한 활동」 — 로봇 · 수학 …', robot.length > 10 && pr.first === 'pr-acts' && pr.li.length >= 3
    && pr.li.some(x => /로봇/.test(x.nm)) && pr.li.some(x => /수학/.test(x.nm)), pr);
  const rb = pr.li.find(x => /로봇/.test(x.nm)) || {}, ma = pr.li.find(x => /수학/.test(x.nm)) || {};
  check('— 기재안에 들어간 것은 ✓ 와 들어간 칸(로봇 → 진로)', rb.st === 'full' && rb.mark === '✓' && rb.where === '진로', rb);
  check('— 아직인 것은 □(굵게)와 넣을 영역(수학 → 자율·진로)', ma.st === 'none' && ma.mark === '□' && ma.where === '자율·진로', ma);
  const cnt = st => pr.li.filter(x => x.st === st).length;
  check('— 오른쪽에 「N개 · 들어감 · 일부 · 아직」 수(목록과 같게), 아래에 표시 뜻',
    pr.sum === `${pr.li.length}개 · 들어감 ${cnt('full')} · 일부 ${cnt('part')} · 아직 ${cnt('none')}` && cnt('full') === 1 && /✓ 기재안에 들어감/.test(pr.legend), [pr.sum, pr.legend]);
  check('— 영역 칸(자율·진로 …)은 그대로', pr.heads.slice(0, 2).join('|') === '자율·자치활동 특기사항|진로활동 특기사항', pr.heads);
  // 처음엔 학생부 차례대로 진로 다음에 넣었다가 선생님 「인쇄할 때 봉사는 젤 아래에」(2026-10-30) — 영역 칸이 다 끝난 맨 아래
  check('봉사활동 — 참여한 활동 목록에는 없고(표로 따로), 맨 아래(행특까지 영역 칸이 다 끝난 뒤)에 「봉사활동 누가기록」',
    !pr.li.some(x => /교과학습도우미/.test(x.nm)) && pr.vol.order.at(-1) === 'pr-vol' && pr.vol.order.indexOf('pr-vol') === pr.vol.order.length - 1
    && pr.vol.order.join() === 'pr-acts,ja,jin,gae,haeng,pr-vol', pr.vol.order);
  check('— 학생 화면의 봉사활동 표와 똑같이: 여덟 칸(시작일자 … 시간 누계) · 같은 줄 · 같은 내용', screenVol.length >= 2 && screenVol[0].length === 8
    && JSON.stringify(pr.vol.rows) === JSON.stringify(screenVol) && pr.vol.rows[0].join('|') === '시작일자|종료일자|영역구분|봉사활동내용|학교/개인 구분|장소 또는 주관 기관명|시간|시간 누계'
    && pr.vol.rows[1][0] === '2026.04.10.' && pr.vol.rows[1][3] === '헌혈' && pr.vol.rows[1][6] === '4' && pr.vol.rows[1][7] === '4', { print: pr.vol.rows, screen: screenVol });
  check('— 오른쪽에 건수 · 총 시간 · 확인용', pr.vol.sum === '1건 · 총 4시간 · 확인용(봉사활동 실적에 입력)', pr.vol.sum);
  // 반 전체 인쇄에도 학생마다
  await p.click('#drPrint summary');
  await p.click('#drPrint [data-pr="all"]');
  await p.waitForFunction(() => (window.__printed || []).length === 2, null, { timeout: 5000 }).catch(() => {});
  const all = await p.evaluate(() => { const box = document.createElement('div'); box.innerHTML = window.__printed.at(-1) || '';
    return [...box.querySelectorAll('.pr-page')].map(pg => ({ nm: pg.querySelector('.pr-nm')?.textContent, n: pg.querySelectorAll('.pr-acts li').length })); });
  check('— 반 전체 인쇄에도 학생마다(이 학생 인쇄와 같은 목록)', all.length >= 2 && all[0].nm === '김가람' && all[0].n === pr.li.length && all.slice(1).every(x => x.n >= 0), all);
  check('— 오류 없음', !p.errors.length, p.errors);
  await p.context().close();
}

// ── 인쇄 — 양면 인쇄용 빈 쪽(선생님 요청 2026-10-30) ── 반 전체를 양면으로 찍을 때 3쪽 학생이 있으면 다음 학생이 그 종이 뒷면부터 찍혀 섞인다 →
// 쪽 수가 홀수인 학생 뒤에 빈 쪽. 크롬은 break-after:right 를 무시해서 앱이 칸 높이를 재고 쪽을 나눈다 —
// 그래서 앱이 센 쪽 수가 크롬이 실제로 찍는 쪽 수(PDF)와 같은지를 학생마다 본다
console.log('\n[인쇄 — 양면 인쇄용 빈 쪽]');
{
  const saved = STORE;
  const S = '학급 행사를 계획하고 친구들과 역할을 나누어 끝까지 책임감 있게 참여함. ';
  const long = S.repeat(26), mid = S.repeat(11), short = S.repeat(2);
  STORE = { ...STORE, 'saenggibuDraft/1-1-1': { ja: long, jin: long, gae: long, haeng: long },   // 3쪽
    'saenggibuDraft/1-1-2': { ja: short, jin: short },                                           // 1쪽
    'saenggibuDraft/1-1-3': { ja: mid, jin: mid, gae: mid, haeng: mid } };                       // 2쪽
  const p = await openAs(KIM, { width: 1440 });
  await p.waitForSelector('#stus .stu');
  await p.click('#stus .stu[data-n="1"]');
  await p.waitForSelector('#drOpenBtn');
  await p.click('#drOpenBtn');
  await p.waitForSelector('#drT-jin', { state: 'visible' });
  await p.evaluate(() => { window.__printed = []; window.print = () => window.__printed.push(document.getElementById('printArea').innerHTML); });
  check('「양면 인쇄용」 은 처음에 켜져 있다(작성 칸 🖨 인쇄 메뉴)', await p.$eval('#drPrDup', x => x.checked));
  const menu = () => p.evaluate(() => { document.getElementById('drPrint').open = true; });
  const printAll = async n => { await menu(); await p.click('#drPrint [data-pr="all"]');
    await p.waitForFunction(n => (window.__printed || []).length === n, n, { timeout: 8000 }).catch(() => {});
    return p.evaluate(() => { const box = document.createElement('div'); box.innerHTML = window.__printed.at(-1) || '';
      return { html: box.innerHTML, secs: [...box.children].map(x => ({ blank: x.classList.contains('pr-blank'), nm: x.querySelector('.pr-nm')?.textContent || '',
        pages: +x.dataset.pages || 0, brk: x.querySelectorAll('.pr-brk').length, html: x.outerHTML })) }; }); };
  // 크롬이 실제로 찍는 쪽 수 — 인쇄 때와 같은 #printArea 를 PDF 로
  const pdfPages = async html => { await p.evaluate(h => { document.getElementById('printArea').innerHTML = h; }, html);
    const buf = await p.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
    return (buf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length; };
  const on = await printAll(1);
  const toastOn = await p.textContent('#toast');
  const kids = on.secs.filter(x => !x.blank);
  check('반 전체 인쇄 — 학생 3명, 쪽 수 3 · 1 · 2 (긴 글 · 짧은 글 · 중간)', kids.map(x => x.pages).join() === '3,1,2', on.secs.map(x => [x.nm, x.pages, x.blank]));
  check('— 쪽 수가 홀수인 학생(3쪽 · 1쪽) 뒤에만 빈 쪽, 맨 끝 학생 뒤에는 없다', on.secs.map(x => x.blank ? '□' : x.pages).join(' ') === '3 □ 1 □ 2', on.secs.map(x => x.blank ? '□' : x.pages));
  check('— 빈 쪽에는 「양면 인쇄를 위해 비워 두었습니다」 한 줄', on.secs.filter(x => x.blank).every(x => /양면 인쇄를 위해 비워 두었습니다/.test(x.html)));
  check('— 쪽을 나눌 자리는 앱이 정한다(3쪽 학생 2곳, 2쪽 학생 1곳, 1쪽 학생 0곳)', kids.map(x => x.brk).join() === '2,0,1', kids.map(x => x.brk));
  const real = [];
  for (const k of kids) real.push(await pdfPages(k.html));
  check('— 앱이 센 쪽 수 = 크롬이 실제로 찍는 쪽 수(학생마다 PDF)', real.join() === kids.map(x => x.pages).join(), { real, app: kids.map(x => x.pages) });
  const whole = await pdfPages(on.html);
  check('— 반 전체 PDF 8쪽, 학생마다 홀수 쪽(새 종이 앞면)에서 시작 — 1 · 5 · 7쪽', whole === 8
    && on.secs.reduce((a, x) => { if (!x.blank) a.st.push(a.at); a.at += x.blank ? 1 : x.pages; return a; }, { at: 1, st: [] }).st.join() === '1,5,7', whole);
  check('— 빈 쪽을 넣었다고 알린다(한 면만 찍을 때는 끄라고)', /양면 인쇄용 빈 쪽 2장/.test(toastOn) && /꺼 주세요/.test(toastOn), toastOn);
  // 끄면 — 빈 쪽도 앱이 나눈 자리도 없이 예전 그대로(크롬이 나눈다). 끈 것은 기억한다
  await menu();
  await p.uncheck('#drPrDup');
  const off = await printAll(2);
  check('끄면 빈 쪽도 앱이 나눈 자리도 없다(예전 그대로)', off.secs.length === 3 && !off.secs.some(x => x.blank || x.brk || x.pages), off.secs.map(x => [x.nm, x.blank, x.brk]));
  check('— 끄고 찍어도 6쪽(3 + 1 + 2 — 앱이 잰 것과 같은 자리에서 크롬이 나눈다)', (await pdfPages(off.html)) === 6);
  check('— 끈 것은 기억한다(이 기기)', await p.evaluate(() => JSON.parse(localStorage.getItem('ynhs-sgb') || '{}').prDup === false));
  // 우리 반 생기부의 「🖨 학생마다 인쇄」 옆에도 같은 값
  await p.click('#drClassBtn');
  await p.waitForSelector('#clsDup', { timeout: 5000 }).catch(() => {});
  check('「우리 반 생기부」 의 「학생마다 인쇄」 옆에도 「양면 인쇄용」 — 같은 값(꺼져 있음)', (await p.$('#clsDup')) && !(await p.$eval('#clsDup', x => x.checked)));
  await p.check('#clsDup');
  await p.click('#clsPrAll');
  await p.waitForFunction(() => (window.__printed || []).length === 3, null, { timeout: 8000 }).catch(() => {});
  const cls = await p.evaluate(() => { const box = document.createElement('div'); box.innerHTML = window.__printed.at(-1) || ''; return box.querySelectorAll('.pr-blank').length; });
  check('— 거기서 켜고 찍어도 빈 쪽 2장', cls === 2 && await p.evaluate(() => JSON.parse(localStorage.getItem('ynhs-sgb') || '{}').prDup === true), cls);
  check('— 오류 없음', !p.errors.length, p.errors);
  await p.context().close();
  STORE = saved;
}

// ── 창체 일정 — 봉사활동 줄 · 줄바꿈(선생님 요청 2026-11-05) ── 진로 「1학기 · 학급별 · 상이 · 10차시」 가 「1학 / 기」 처럼 접혔다 → 날짜·교시 칸은 한 줄.
// 「자율·자치활동(봉사활동)」 은 나이스 「자율·자치활동 누가기록」 탭에서 입력하므로 눈에 띄게(주황 바탕 · 「누가기록 입력」) + 표 위에 설명.
// 설명이 「봉사활동 누가기록」 으로 잘못 안내하고 있었다(선생님 2026-12-17 「나이스 자율자치활동 누가기록 탭에서 입력해야해」). 지어낸 2학년 일정
console.log('\n[창체 일정 — 봉사활동 줄 · 줄바꿈]');
{
  const saved = STORE;
  STORE = JSON.parse(JSON.stringify(STORE));
  const m = STORE['saenggibu/meta'], base = m.schedules[0], id2 = base.id + 'x2';
  m.schedules.push({ ...base, id: id2, sheet: '<누>창의(2학년 창체)', title: '2학년 창의적 체험활동 상황', grade: 2, rows: [
    { v: ['1학기', '학급별', '상이', '10차시', 1, null, null, null, 1, '진로활동', '진로 탐색하기-미래 계획 세우기'] },
    { v: [6, 16, '화', '1~3', 3, 3, null, null, null, '자율·자치활동', '단체 수련 활동'] },
    { v: [6, 16, '화', '4~5', 2, 2, null, 2, null, '자율·자치활동(봉사활동)', '교내 질서 캠페인 활동'] },
    { v: [6, 17, '수', '4~5', 2, 2, null, 2, null, '자율·자치활동(봉사활동)', '하천 정화 활동'] }] });
  const p = await openAs(KIM, { width: 1280 });
  await p.waitForSelector('#views button[data-view="sch"]');
  await p.click('#views button[data-view="sch"]');
  await p.click(`#schTabs [data-id="${id2}"]`);
  await p.waitForFunction(() => document.querySelectorAll('table.sch tbody tr').length === 4, null, { timeout: 5000 }).catch(() => {});
  const r = await p.evaluate(() => {
    const trs = [...document.querySelectorAll('table.sch tbody tr')];
    const lines = td => { const rg = document.createRange(); rg.selectNodeContents(td); return new Set([...rg.getClientRects()].map(x => Math.round(x.top))).size; };
    return { vol: trs.map(tr => tr.classList.contains('vol')), tag: trs.map(tr => tr.querySelector('.sch-vol-tag')?.textContent || ''),
      bg: trs.map(tr => getComputedStyle(tr.cells[0]).backgroundColor),
      note: document.querySelector('.sch-vol-note')?.textContent.replace(/\s+/g, ' ').trim() || '',
      wrap: [...trs[0].cells].slice(0, 4).map(td => [td.textContent, getComputedStyle(td).whiteSpace, lines(td)]) };
  });
  check('창체 일정 — 날짜·교시 칸은 줄바꿈 없이(1학기 · 학급별 · 상이 · 10차시 — 한 줄)', r.wrap.length === 4 && r.wrap.every(([, ws, n]) => ws === 'nowrap' && n === 1), r.wrap);
  check('— 봉사활동 줄(자율·자치활동(봉사활동))만 주황 바탕 + 「누가기록 입력」', r.vol.join() === 'false,false,true,true' && r.tag[2] === '누가기록 입력'
    && r.tag[3] === '누가기록 입력' && !r.tag[0] && !r.tag[1] && r.bg[2] !== r.bg[1] && r.bg[2] === r.bg[3], r);
  check('— 표 위에 설명: 봉사활동 2건 · 4시간 — 나이스 「자율·자치활동 누가기록」 탭에서 입력', /봉사활동 2건 · 4시간/.test(r.note)
    && /나이스 「자율·자치활동 누가기록」 탭에서 입력/.test(r.note), r.note);
  check('— 「봉사활동 누가기록」 으로 안내하지 않는다 (2026-12-17 신고)', !/봉사활동 누가기록/.test(r.note), r.note);
  await p.click('#schKinds .chip[data-k="jin"]');
  await p.waitForFunction(() => document.querySelectorAll('table.sch tbody tr').length === 1, null, { timeout: 5000 }).catch(() => {});
  check('— 봉사 줄이 없으면(진로만) 설명도 없다', !(await p.$('.sch-vol-note')));
  check('— 오류 없음', !p.errors.length, p.errors);
  await p.context().close();
  STORE = saved;
}

await b.close();

// ── 4. 앱에 붙인 곳 ──
console.log('\n[앱 연결]');
const IDX = fs.readFileSync(ROOT + '/index.html', 'utf8');
const USG = fs.readFileSync(ROOT + '/usage.html', 'utf8');
const RULES = fs.readFileSync(ROOT + '/firestore.rules', 'utf8');
// 생기부 작성 인쇄 — 쪽 여백을 0 으로 둬야 브라우저 머리말·꼬리말(주소·날짜·쪽 번호)이 안 찍힌다(선생님 요청 2026-10-28). 색은 그대로
check('인쇄 — 쪽 여백 0(브라우저 머리말·꼬리말이 안 찍힘), 컬러 그대로', /@page\s*\{\s*size:\s*A4;\s*margin:\s*0;?\s*\}/.test(HTML) && /print-color-adjust:\s*exact/.test(HTML));
check('탭·메뉴는 처음엔 숨김', /id="tabSaenggibu" style="display:none;"/.test(IDX) && /id="navSaenggibu" style="display:none;"/.test(IDX));
// 누구에게 드러내나 — SGB_OPEN_ALL 하나로(test 는 교사 전체, 운영 ynhs 는 지금 관리자만 — 선생님이 먼저 써 본다, 2026-10-29)
const openAll = (IDX.match(/const SGB_OPEN_ALL = (true|false);/) || [])[1];
check(`드러내는 조건이 한 곳 — SGB_OPEN_ALL(지금 ${openAll === 'true' ? '교사 전체' : '관리자만'})이거나 관리자`, !!openAll
  && /if \(SGB_OPEN_ALL \|\| _IS_ADMIN\(\)\) \{\s*\[\s*'navSaenggibu',\s*'tabSaenggibu'\s*\]\.forEach/.test(IDX));
const pages = (IDX.match(/\[('home'[^\]]*)\]\.forEach\(p => \{/) || [])[1] || '';
check('탭 전환 목록에 들어 있다', pages.includes("'saenggibu'") && IDX.includes("if(page === 'saenggibu') openSaenggibuFrame();"));
check('프레임 주소에 버전', IDX.includes('saenggibu.html?in=1&v=${encodeURIComponent(APP_VER)}'));
check('사용 현황에 이름이 있다', USG.includes("saenggibu:'📑 생기부 보조자료'"));
check('앱·사용 현황 버전이 같다', IDX.match(/const APP_VER = '([^']+)'/)[1] === USG.match(/const APP_VER = '([^']+)'/)[1]);
// 담임 작성 — 그 반 담임과 앱 관리자만(실제 허용·거부는 tests/saenggibu-draft-rules.test.mjs 가 에뮬레이터로)
for (const c of ['saenggibuDraft', 'saenggibuDraftHist']) {
  const m = RULES.match(new RegExp(`match /${c}/\\{key\\} \\{([^}]*)\\}`));
  check(`규칙 ${c} — 그 반 담임과 앱 관리자만(다른 반은 조회도 못 한다)`,
    m && /allow read, write: if isDraftKey\(key\) && \(isAppAdmin\(\) \|\| isHomeroomOf\(draftClass\(key\)\)\);/.test(m[1]), m && m[1]);
}
for (const c of ['saenggibu', 'saenggibuStu', 'saenggibuAct']) {
  const m = RULES.match(new RegExp(`match /${c}/\\{docId\\} \\{([^}]*)\\}`));
  check(`규칙 ${c} — 읽기·쓰기 교사 전체(부서가 바로 올린다)`, m && /allow read:\s*if isYnhsTeacher\(\);/.test(m[1]) && /allow write: if isYnhsTeacher\(\);/.test(m[1]), m && m[1]);
}
// 사용설명서 — 통합앱 설명서(manual.html)와 같은 형식으로 따로 한 장, 핵심 먼저(선생님 요청 2026-10-29).
// 담임 / 부서·교과 두 탭으로 나눔(선생님 요청 2026-10-29) — 스크립트 없이 주소 끝(#write · #upload · 절 #w1 · #u1 …)으로 고른다.
// 앱의 단추·알림 이름을 바꾸면 설명서도 고치라고 여기서 걸린다
{
  const SMAN = fs.readFileSync(ROOT + '/saenggibu-manual.html', 'utf8');
  const MAN = fs.readFileSync(ROOT + '/manual.html', 'utf8');
  const style = s => (s.match(/<body>\s*<style>([\s\S]*?)<\/style>/) || [])[1] || '';
  check('생기부 사용설명서 — 통합앱 설명서와 같은 형식(같은 스타일에 덧붙임 · 왼쪽 목차), 맨 위에 탭 둘(담임 선생님 / 부서·교과 선생님)', style(MAN).length > 1000 && style(SMAN).startsWith(style(MAN))
    && SMAN.includes('<aside>') && /<main>\s*<nav class="tabs"[^>]*>\s*<a class="tab w" href="#write">[\s\S]*?담임 선생님[\s\S]*?<a class="tab u" href="#upload">[\s\S]*?부서·교과 선생님/.test(SMAN));
  check('— 탭마다 맨 위가 「이것만 알면 됩니다」(담임 네 단계 · 부서·교과 세 단계)',
    /<div class="panel" id="write">\s*<div class="page">[\s\S]*?<h1>이것만 알면 됩니다<\/h1>[\s\S]*?<h2>네 단계<\/h2>/.test(SMAN)
    && /<div class="panel" id="upload">\s*<div class="page">[\s\S]*?<h1>이것만 알면 됩니다<\/h1>[\s\S]*?<h2>세 단계<\/h2>/.test(SMAN));
  const wPart = SMAN.slice(SMAN.indexOf('<div class="panel" id="write">'), SMAN.indexOf('<div class="panel" id="upload">')), uPart = SMAN.slice(SMAN.indexOf('<div class="panel" id="upload">'));
  check('— 담임 절(1~10)은 담임 탭에, 부서·교과 절(1~6)은 그 탭에', wPart.length > 1000 && [...Array(10)].every((_, i) => wPart.includes(`<section id="w${i + 1}">`))
    && [...Array(6)].every((_, i) => uPart.includes(`<section id="u${i + 1}">`)) && !/<section id="u/.test(wPart) && !/<section id="w/.test(uPart));
  const ids = [...SMAN.matchAll(/<a href="#([a-z0-9]+)">/g)].map(m => m[1]);
  check('— 목차가 가리키는 절이 다 있다(담임 1~10 · 부서·교과 1~6 + 핵심 둘)', ids.length >= 18 && ids.every(id => SMAN.includes(`id="${id}"`)), ids.filter(id => !SMAN.includes(`id="${id}"`)));
  const imgs = [...SMAN.matchAll(/<img [^>]*src="([^"]*)"/g)].map(m => m[1]);
  check('— 그림은 모두 파일 안에(data:image/png), 바깥 주소·스크립트 없음, 예시 자료라고 밝힌다', imgs.length >= 18 && imgs.every(u => u.startsWith('data:image/png;base64,'))
    && !/<script/i.test(SMAN) && !/(src|href)="https?:/i.test(SMAN) && SMAN.includes('예시 자료로 재현했습니다'), imgs.length);
  const labels = ['✏️ 작성', '🔤 맞춤법', '📋 복사한 글 반영', '📘 반 전체', '📘 우리 반 생기부', '📘 반별 생기부', '🖨 인쇄', '행특 빼고 인쇄', '학생마다 인쇄', '엑셀로 저장',
    '📄 양식 받기', '📤 엑셀 올리기', '↗ 새 창', '행특 가리기', '다른 창에서 이 칸이 수정되었습니다.', '다른 창에서 수정된 내용을 불러왔습니다', '그 글로 바꾸기', '이 창 글로 저장',
    '저장하지 못했습니다', '이미 ', '에 들어간 문장입니다 — 한 번 더 누르면 붙입니다', '✏️ 작성하러 가기', '⚠ 확인 필요', '⚠ 유의 사항',
    // 부서·교과 탭 — 양식·미리보기·활동별
    '기재 내용만', '추가 기재 칸', '⚠ 확인할 시트', '반·번호·이름 확인', '활동명이 같습니다', '합치기', '이걸로 교체', '따로 추가', '건너뛰기(그대로 둠)', '선생님이 올리는 중입니다',
    '새로 추가', '내용이 바뀜', '올렸습니다', '활동별', '활동·부서 찾기', '수정만', '⚙ 관리',
    // 한 기록이 두 영역에 — 카드 표시와 붙일 때 알림
    '곳에 들어감', '에 들어간 기록입니다 — 한 기록은 한 영역에만 씁니다',
    // 기재요령 점검 · 인쇄(봉사활동 누가기록 · 양면 인쇄용)
    '기재요령 점검', '그 자리로', '괜찮음', '모두 고치기', '봉사활동 누가기록', '양면 인쇄용', '이 쪽은 양면 인쇄를 위해 비워 두었습니다',
    // 덜 끝난 업로드 알림 · 같은 계정 다른 창 · 바로잡기(2026-10-31)
    '선생님이 자료를 올리는 중입니다', '지난 업로드가 끝나지 않았습니다', '이 계정의 다른 창에서 올리는 중입니다', '바로잡았습니다', '새로 보기'];
  const gone = labels.filter(l => !SMAN.includes(l) || !HTML.includes(l));
  check('— 설명서가 부르는 단추·알림 이름이 앱에 그대로 있다(앱에서 이름을 바꾸면 여기서 걸린다)', !gone.length && HTML.includes('→ ${DR_NAME[k]}') && HTML.includes('에 들어감`')
    && SMAN.includes('→ 자율') && SMAN.includes('✓ 진로에 들어감'), gone);
  // 통합앱 설명서의 14번 절은 생기부 탭을 교사 전체에 열었을 때만(index.html 의 SGB_OPEN_ALL). 관리자만 볼 때 넣으면 다른 선생님은 없는 탭을 읽게 된다
  const OPEN_ALL = /const SGB_OPEN_ALL = true;/.test(fs.readFileSync(ROOT + '/index.html', 'utf8'));
  const s14 = MAN.includes('<a href="#s14"><i>14</i>생기부 보조자료</a><a href="#s15"><i>15</i>Q&A</a>')
    && /<section id="s14"><h2 class="sh"><span class="n">14<\/span>생기부 보조자료<\/h2>[\s\S]*?href="saenggibu-manual\.html#write"[\s\S]*?href="saenggibu-manual\.html#upload"[\s\S]*?<section id="s15"><h2 class="sh"><span class="n">15<\/span>Q&A<\/h2>/.test(MAN);
  check(OPEN_ALL ? '통합앱 사용설명서 — 14번 절 「생기부 보조자료」(탭마다 가는 단추 둘), Q&A 는 15번(생기부 탭을 교사 전체에 열었다)'
    : '통합앱 사용설명서 — 생기부 탭이 관리자만이라 14번 절이 없다(열 때 넣는다)', OPEN_ALL ? s14 : !MAN.includes('생기부 보조자료</h2>') && !MAN.includes('saenggibu-manual.html'));
  const mids = [...MAN.matchAll(/<a href="#([a-z0-9]+)">/g)].map(m => m[1]);
  check('— 통합앱 설명서 목차도 절이 다 있다', mids.length >= 16 && mids.every(id => MAN.includes(`id="${id}"`)), mids.filter(id => !MAN.includes(`id="${id}"`)));
  // 탭 동작 — 브라우저로 연다: 처음엔 담임, 탭·목차·주소 끝으로 바뀌고, 폰 폭에서 가로로 넘치지 않는다
  const mb = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const url = 'file://' + ROOT + '/saenggibu-manual.html';
  const st = p => p.evaluate(async () => {
    await Promise.all(document.getAnimations().map(a => a.finished));   // 탭 테두리 색이 바뀌는 0.1초를 기다린다
    const vis = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none'; };
    return { w: vis('#write'), u: vis('#upload'), tw: vis('aside .tw'), tu: vis('aside .tu'),
      on: [...document.querySelectorAll('.tab')].filter(t => getComputedStyle(t).borderTopColor === 'rgb(0, 107, 255)').map(t => t.classList[1]).join(),
      sx: document.documentElement.scrollWidth, vw: innerWidth };
  });
  const pc = await (await mb.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await pc.goto(url);
  const t0 = await st(pc);
  check('설명서 탭 — 처음 열면 담임 쪽만(왼쪽 목차도 담임), 「담임 선생님」 탭이 켜짐', t0.w && !t0.u && t0.tw && !t0.tu && t0.on === 'w', t0);
  await pc.click('.tab.u');
  const t1 = await st(pc);
  check('— 「부서·교과 선생님」 탭을 누르면 그쪽만(목차도 바뀜)', !t1.w && t1.u && !t1.tw && t1.tu && t1.on === 'u', t1);
  await pc.click('aside .tu a[href="#u4"]');
  const t2 = await st(pc);
  check('— 그 탭 목차에서 절로 가도(#u4) 탭은 그대로', !t2.w && t2.u && t2.on === 'u', t2);
  await pc.goto(url + '#w9');
  const t3 = await st(pc);
  check('— 주소 끝이 담임 절(#w9)이면 담임 쪽', t3.w && !t3.u && t3.on === 'w', t3);
  await pc.goto(url + '#upload');
  const t4 = await st(pc);
  check('— 통합앱 설명서의 「📤 부서·교과 선생님 설명서」(#upload)로 들어오면 그 탭', !t4.w && t4.u && t4.on === 'u', t4);
  const ph = await (await mb.newContext({ viewport: { width: 390, height: 844 }, isMobile: true })).newPage();
  await ph.goto(url);
  const t5 = await st(ph);
  check('— 폰 폭: 왼쪽 목차 대신 「자세히 보기」 위 바로가기, 가로로 넘치지 않음', !t5.tw && !t5.tu && t5.sx <= t5.vw
    && await ph.evaluate(() => getComputedStyle(document.querySelector('#write .toc-m')).display === 'flex'), t5);
  await ph.click('.tab.u');
  const t6 = await st(ph);
  check('— 폰에서도 탭이 바뀌고 넘치지 않음', !t6.w && t6.u && t6.on === 'u' && t6.sx <= t6.vw, t6);
  await mb.close();
}

fs.rmSync(TMP, { recursive: true, force: true });
console.log(`\n${pass} 통과, ${fail} 실패`);
process.exit(fail ? 1 : 0);
