// ==============================================================
//  8선거구 소통창구 - 서버 (구글 시트에 붙어 있는 Apps Script)
// ==============================================================
//
// ■ 이 파일이 하는 일
//   휴대폰 앱(소통창구)이 글을 보내고 읽을 때, 이 파일이 구글 시트에 적고 꺼내 줍니다.
//   앱 화면은 따로 있고(GitHub Pages), 이 파일은 그 화면이 부르는 '창구'입니다.
//
// ■ 사람이 바꾸는 값은 어디에?
//   - 입장 코드, 선거구 인원수, 예전 링크 안내 주소 → 시트의 「설정」 탭 (코드를 고칠 필요 없음)
//   - 탭 이름, 도배 방지 한도 같은 기술 설정 → 바로 아래 '설정 묶음' (보통은 건드리지 않습니다)
//   - 시트를 어떻게 쓰는지는 시트의 「사용법」 탭에 있습니다.
//
// ■ 이 파일을 고친 뒤 반영하는 법 (브라우저만 있으면 됩니다)
//   1. 시트 위쪽 메뉴 [확장 프로그램] → [Apps Script] 를 엽니다.
//   2. 고친 뒤 저장(디스크 아이콘)합니다.
//   3. 오른쪽 위 [배포] → [배포 관리] → 연필(수정) 아이콘 → '버전'에서 [새 버전] → [배포].
//      이렇게 하면 앱이 쓰는 주소가 그대로 유지됩니다.
//      ([새 배포]를 누르면 주소가 바뀌니, 그때는 앱의 주소 한 줄도 바꿔야 합니다. 「사용법」 탭 참고)
//   ※ clasp 같은 개발자 도구는 쓰지 않아도 됩니다(선택 사항).
//
// ■ 라인은 둘로 나뉩니다.
//  - 블라인드 라인: 「고충(비공개)」 탭. 고충과 '대의원에게 바라는 점'이 쌓입니다. 앱에는 건수만 보이고,
//    보낸 사람만 접수번호 + 확인코드로 진행과 답변을 봅니다.
//  - 공개 라인: 「안건」 「처리기록」 「댓글」 탭. 조합원이 제안한 안건은 '검토 대기'로 들어오고
//    대의원이 '공개'로 바꾸면 앱에 나타납니다. 진행 과정은 모두가 봅니다.
//  - 대의원대회: 의견 투표는 카톡 단톡방에서 하고, 「대의원대회」 탭에 결과와 대의원의 실제 투표를 적으면
//    앱의 안건 타임라인에 공개됩니다.
//  - 공지 사진 읽기: 구글 드라이브 「공지 넣기」 폴더에 공지 사진·PDF를 넣으면 Gemini(구글 AI)가 읽어서
//    「소식」「일정」 탭에 '확인 대기'로 넣습니다. 대의원이 확인하고 '공개'로 바꿔야 앱에 보입니다. (맨 아래 부분)
//  - 기록 복구: 휴대폰을 바꿔도 '보낸 글 목록'을 되찾을 수 있게, 휴대폰에서 미리 잠근(암호화한) 기록만
//    숨김 탭 「복구(암호화)」에 맡아 둡니다. 서버는 열쇠가 없어서 내용을 볼 수 없습니다.
// 이름, 사번, 구글 계정, 시각은 어디에도 저장하지 않습니다(날짜만).
//
// ■ 주의: 각 탭의 '열 순서'를 바꾸거나 열을 끼워 넣으면 안 됩니다. 서버는 열의 위치(A열, B열 …)로 읽습니다.
//   (1행 제목 글자는 서버가 읽지 않으므로 바꿔도 괜찮습니다.)

// ==============================================================
//  설정 묶음 (기술 설정) - 보통은 바꾸지 않습니다
// ==============================================================

// 탭 이름. 시트에서 탭 이름을 바꾸면 여기도 똑같이 바꿔야 합니다.
var TAB = {
  SETTINGS: '설정',            // 입장 코드, 인원수 등 (사람이 고치는 값)
  GRIEV: '고충(비공개)',        // 블라인드 라인
  ISSUE: '안건',               // 공개 안건
  HIST: '처리기록',             // 안건 진행 기록
  COMMENT: '댓글',             // 안건 댓글
  MEET: '대의원대회',           // 대회 투표 기록
  EVENT: '일정',               // 앱 달력
  NEWS: '소식',                // 앱 공지
  MEAL: '식사메뉴',            // (숨김) 식사메뉴 사진 기록 (사진은 드라이브 「소통창구_식사메뉴」 폴더)
  PROD: '주간생산계획',        // (숨김) 주간생산계획 사진 기록 (사진은 드라이브 「소통창구_주간생산계획」 폴더)
  SEATS: '참여기록',            // (숨김) 휴대폰 자리 지문
  BACKUP: '복구(암호화)',        // (숨김) 암호화된 기록 보관
  IMPORT_LOG: '공지 읽기 기록', // (숨김) 공지 사진 읽기 결과 한 줄씩
  HOME: '홈',                  // 관리판 (메뉴로 자동 생성)
  HELP: '사용법'                // 설명서 (메뉴로 자동 생성)
};

// 「설정」 탭에서 서버가 읽는 칸
var CELL = {
  GATE: 'B1',      // 입장 코드 (비워 두면 코드 없이 열림)
  CAP: 'B2',       // 선거구 인원수 (비워 두면 자리 제한 없음)
  NEXT_URL: 'B6',  // 예전 링크로 들어온 사람을 보낼 새 앱 주소
  GEMINI_KEY: 'B8', // 공지 사진 읽기용 Gemini API 키 (스크립트 속성 GEMINI_API_KEY 가 있으면 그쪽을 먼저 씀)
  TEST: 'B11',     // 대표 테스트 코드 (이 코드로 들어오면 자리를 안 쓰고, 쓴 글은 남에게 안 보임)
  ADMIN: 'B12',    // 대의원 코드 (보기용 칸. 서버 기준은 스크립트 속성 adminCode. 손으로 고치거나 지우면 새 무작위 코드로 바뀜)
  DIST: 'B10'      // 선거구 이름 (비워 두면 '8선거구'). 다른 선거구가 복사해 쓸 때 [처음 설정] 메뉴로 적음
};

// 도배·무작위 대입 방지 한도 (10분 동안 앱 전체 기준, 넉넉하게)
var LIMIT = {
  gateFailAll: 300,        // 입장 코드 틀림 (앱 전체, 10분)
  ping: 3000,              // 하루 한 번 참여 기록
  grievance: 300,          // 고충 보내기
  checkGrievance: 3000,    // 보낸 글 확인
  issue: 100,              // 안건 제안
  like: 1000,              // 공감
  comment: 300,            // 댓글
  report: 300,             // 댓글 신고
  backupSaveDevice: 60,    // 기록 맡기기 (휴대폰 하나당, 10분)
  backupSaveAll: 3000,     // 기록 맡기기 (앱 전체, 10분)
  backupLoadAll: 1000,     // 기록 되찾기 시도 (앱 전체, 10분)
  backupMissDevice: 5,     // 기록 되찾기 실패 (휴대폰 하나당, 6시간)
  backupMissAll: 300,      // 기록 되찾기 실패 (앱 전체, 10분)
  backupBlobMax: 40000,    // 맡길 수 있는 기록 크기 (글자 수)
  backupKeepDays: 400,     // 이만큼 저장이 없던 맡긴 기록은 지움
  seatIdleDays: 90         // 기본값: 자리가 다 찼을 때, 이만큼 안 연 휴대폰의 자리를 넘겨줌 (대의원 모드에서 60·90·180일·끔 선택)
};

var MAX_FAIL = 5;                                             // 번호 하나당 틀릴 수 있는 횟수 (6시간)
var DELETED = '삭제';    // 지운 글 표시 (내용은 비우고 줄은 남김, 「관리 기록」 탭에 한 줄)
var ADM_NAME = '대의원';  // 대의원이 쓴 댓글 표시 (댓글 H열)
var ADM_LOG = '관리 기록';
var HIDE_REPORTS = 3;                                         // 신고가 이만큼 쌓이면 댓글을 자동으로 숨김
var SMALL = 3;                                                // 이보다 적은 건수는 '3건 미만'으로만 공개
var TZ = 'Asia/Seoul';                                        // 날짜는 항상 한국 시간 기준
var SIX_HOURS = 21600;                                        // 캐시에 담을 수 있는 가장 긴 시간(초)

// 앱 화면과 똑같이 맞춰야 하는 값 (바꾸면 앱 화면도 같이 바꿔야 함)
var STAGES = ['접수', '검토', '회사 전달', '협의'];          // 안건 진행 단계
var ENDS = ['반영 완료', '미반영 종결', '보류'];               // 안건 끝 상태
var ALL_STAGES = STAGES.concat(ENDS);
var G_STAGES = ['접수', '확인', '처리 중', '답변 완료'];       // 고충 처리 단계
var CATS = ['안전', '근무환경', '임금·수당', '근무시간·교대', '복지', '기타'];
var KINDS = ['고충', '대의원에게'];
var ISSUE_STATES = ['검토 대기', '공개', '비공개'];            // 안건 F열 ('공개'만 앱에 보임)
var ISSUE_SRCS = ['조합원 제안', '대의원', '고충에서'];          // 안건 H열 (앱의 '출처' 표시)
var CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';           // 헷갈리는 0 O 1 I 제외

// 공지 사진 읽기 (Gemini). 자세한 쓰는 법은 시트의 「사용법」 탭.
var NOTICE = {
  model: 'gemini-3.6-flash',      // Gemini 모델 이름 (v25). 구글이 내리면(404) GEM_MODELS·내 키의 모델 목록에서 다음 무료 모델로 알아서 바꿔요
  folder: '공지 넣기',             // 시트와 같은 드라이브 폴더 안에 만드는 폴더 이름
  doneFolder: '처리됨',            // 다 읽은 파일을 옮겨 두는 폴더 (공지 넣기 안)
  everyMinutes: 15,               // 자동 읽기 간격(분). 1, 5, 10, 15, 30 중 하나
  perRun: 10,                     // 한 번에 읽는 파일 수
  maxBytes: 15 * 1024 * 1024,     // 이보다 큰 파일은 읽지 않음
  timeBudgetMs: 270000,           // 4분 30초가 지나면 남은 파일은 다음 번에 (Apps Script는 6분에 멈춤)
  maxTries: 3,                    // 같은 파일이 이만큼 실패하면 더 읽지 않음
  logKeep: 300                    // 「공지 읽기 기록」 탭에 남길 줄 수
};
var PENDING = '확인 대기';                                    // 소식·일정 F열. 이 값인 줄은 앱에 보이지 않음
var SHOW_STATES = [PENDING, '공개'];                          // 소식·일정 F열 선택 목록 (비워 두면 공개와 같음)
var NOTICE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'];

// ==============================================================
//  앱 열기 (예전 링크)
// ==============================================================
function doGet(e) {
  // v28: 알림 종류만 알려 주는 공개 창구 (내용·시각·개인정보 없음). 휴대폰 서비스 워커가 알림을 띄우기 직전에 물어봐요
  if (e && e.parameter && str_(e.parameter.fn) === 'pushKind') return ContentService.createTextOutput(JSON.stringify(pushKind())).setMimeType(ContentService.MimeType.JSON);
  // 「설정」 B6에 새 앱 주소(설치형)가 있으면 그쪽으로 안내합니다. 비어 있으면 예전처럼 여기서 앱이 열립니다.
  var s = SpreadsheetApp.getActive().getSheetByName(TAB.SETTINGS), next = s ? str_(s.getRange(CELL.NEXT_URL).getValue()) : '';
  if (/^https:\/\/[^\s"'<>]+$/.test(next)) {
    var u = next.replace(/&/g, '&amp;');
    return HtmlService.createHtmlOutput('<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<div style="font:17px/1.6 -apple-system,sans-serif;padding:48px 24px;text-align:center;color:#191f28">' +
      '<h2 style="margin:0 0 12px">소통창구 주소가 바뀌었어요</h2><p style="color:#4e5968;margin:0 0 28px">홈 화면에 앱으로 설치할 수 있는 새 주소로 옮겼어요.</p>' +
      '<a id="go" href="' + u + '" target="_top" style="display:block;background:#2b5ef5;color:#fff;text-decoration:none;padding:16px;border-radius:16px;font-weight:600">새 주소로 열기</a>' +
      '<p style="color:#8b95a1;font-size:14px;margin:16px 0 0">이 휴대폰의 입장 상태, 내 자리 코드, 보낸 글 목록도 함께 옮겨져요.</p></div>' +
      // 이 휴대폰에 저장된 기록을 주소 끝(#)에 실어 보냅니다. # 뒤는 서버로 전송되지 않고, 새 앱이 읽은 즉시 지웁니다.
      '<script>(function(){function g(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}' +
      'var t={s:g("seat8")||"",g:g("gate8")||"",m:(g("mine8")||[]).slice(0,20),l:(g("liked8")||[]).slice(0,200)};if(!t.s&&!t.g&&!t.m.length)return;' +
      'var c=btoa(unescape(encodeURIComponent(JSON.stringify(t)))).replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"");' +
      'var a=document.getElementById("go");a.href=a.href.split("#")[0]+"#m="+c})()</script>')
      .setTitle(distName_() + ' 소통창구');
  }
  var out = HtmlService.createHtmlOutputFromFile('Index'), dn = distName_();
  if (dn !== '8선거구') out = HtmlService.createHtmlOutput(out.getContent().split('8선거구').join(escHtml_(dn)));
  return out
    .setTitle(dn + ' 소통창구')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}

// ==============================================================
//  앱이 부르는 창구 (JSON)
// ==============================================================
// 화면은 text/plain으로 {fn, args}를 보내고 {ok, data | error}를 받습니다. 아래 목록에 있는 함수만 부를 수 있습니다.
var WRITES = { submitGrievance: 1, submitIssue: 1, likeIssue: 1, addComment: 1, reportComment: 1, clearTest: 1 };
var ADM_READS = ['logout', 'appData', 'admCode', 'stats', 'grievList', 'issueList', 'commentList', 'rows', 'blocks', 'noticeRead', 'seatList', 'waitList', 'pushSub', 'pushUnsub', 'testModeGet', 'mealList', 'mealImg', 'prodList', 'prodImg', 'photoOcr', 'aiParseEvents'];
function doPost(e) {
  var out;
  _TM = false;
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var fns = { getData: getData, submitGrievance: submitGrievance, checkGrievance: checkGrievance, submitIssue: submitIssue,
      likeIssue: likeIssue, addComment: addComment, reportComment: reportComment, ping: ping,
      saveBackup: saveBackup, loadBackup: loadBackup, getMeta: getMeta, clearTest: clearTest,
      adminLogin: adminLogin, admin: admin, adminSetup: adminSetup,
      seatCheck: seatCheck, pushKey: pushKey, pushSub: pushSub, pushUnsub: pushUnsub, pushProbe: pushProbe, mealImg: mealImg, prodImg: prodImg, pushKind: pushKind };
    if (!Object.prototype.hasOwnProperty.call(fns, req.fn)) throw new Error('알 수 없는 요청입니다');
    var args = Array.isArray(req.args) ? req.args.slice(0, 5) : [];
    if (req.fn === 'pushKind') return ContentService.createTextOutput(JSON.stringify(pushKind())).setMimeType(ContentService.MimeType.JSON);   // v28: { kind } 만
    out = { ok: true, data: fns[req.fn].apply(null, args) };
    // 테스트 모드에서 한 일은 조합원 화면 새로고침 신호(bump_)도, 알림(pushCheck_)도 보내지 않아요
    if (!_TM && !(req.fn === 'admin' && TM_ACTS[String(args[1])]) && (WRITES[req.fn] || (req.fn === 'admin' && ADM_READS.indexOf(String(args[1])) < 0))) bump_();
    if (!_TM && req.fn === 'admin' && PUSH_ACTS[String(args[1])]) try { pushCheck_(); } catch (e) {}   // 새 소식·안건이면 알림
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  _TM = false;
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

// ==============================================================
//  공통 도우미
// ==============================================================
// 예전 행의 출처 값(옛 낱말)도 새 말로 보여 줘요. 새로 쓰는 값은 ISSUE_SRCS[0].
var OLD_SRC = '\uB3D9\uB8CC \uC81C\uC548';
function srcName_(v) { v = str_(v); return !v || v === OLD_SRC ? ISSUE_SRCS[0] : v; }
// 시트에 남은 옛 낱말을 새 말로 (대의원 모드 fixWords에서 씀)
function noWord_(t) {
  var W = '\uB3D9\uB8CC';
  return String(t).split('다른 ' + W + '는').join('다른 사람은').split(W + '들').join('조합원들').split(W + '가').join('조합원이')
    .split(W + '는').join('조합원은').split(W + '를').join('조합원을').split(W + '와').join('조합원과').split(W).join('조합원');
}
// 설정·홈·대시보드·사용법·인수인계 탭의 글, 모든 탭의 머리글·메모, 안건 출처 값만 고쳐요 (사람이 쓴 글 내용은 건드리지 않음)
function fixWords_() {
  var W = '\uB3D9\uB8CC', ss = SpreadsheetApp.getActive(), n = { cells: 0, notes: 0, src: 0, tabs: [] };
  ss.getSheets().forEach(function (s) {
    if (s.getType && s.getType() !== SpreadsheetApp.SheetType.GRID) return;   // 차트 전용 시트 등은 건너뜀
    var name = s.getName(), lr = s.getLastRow(), lc = s.getLastColumn();
    if (!lr || !lc) return;
    var whole = [TAB.SETTINGS, TAB.HOME, TAB.HELP].indexOf(name) >= 0 || /인수인계|대시보드/.test(name);
    var rows = whole ? lr : 1, rg = s.getRange(1, 1, rows, lc), v = rg.getValues(), f = rg.getFormulas(), hit = 0;
    for (var i = 0; i < rows; i++) for (var j = 0; j < lc; j++) {
      if (typeof v[i][j] === 'string' && !f[i][j] && v[i][j].indexOf(W) >= 0) { s.getRange(i + 1, j + 1).setValue(noWord_(v[i][j])); n.cells++; hit++; }
    }
    var nt = s.getRange(1, 1, lr, lc).getNotes();
    for (var a = 0; a < nt.length; a++) for (var b = 0; b < lc; b++) {
      if (nt[a][b] && nt[a][b].indexOf(W) >= 0) { s.getRange(a + 1, b + 1).setNote(noWord_(nt[a][b])); n.notes++; hit++; }
    }
    // 드롭다운 목록(데이터 확인)에 남은 옛 낱말도 새 말로 (예전 열 배치에서 남은 규칙 포함)
    var vr = s.getRange(1, 1, s.getMaxRows(), s.getMaxColumns());
    if (vr.getDataValidations) {
      var dv = vr.getDataValidations(), dvHit = 0;
      var nv = dv.map(function (row) { return row.map(function (rule) {
        if (!rule) return null;
        var vals = rule.getCriteriaValues && rule.getCriteriaValues(), list = vals && vals[0];
        if (rule.getCriteriaType() !== SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST || !Array.isArray(list) || list.join('|').indexOf(W) < 0) return rule;
        dvHit++;
        return rule.copy().requireValueInList(list.map(noWord_), vals[1] !== false).build();
      }); });
      if (dvHit) { vr.setDataValidations(nv); n.rules = (n.rules || 0) + dvHit; hit++; }
    }
    if (name === TAB.ISSUE && lr >= 2) {
      var h = s.getRange(2, 8, lr - 1, 1).getValues();
      for (var k = 0; k < h.length; k++) if (str_(h[k][0]) === OLD_SRC) { s.getRange(k + 2, 8).setValue(ISSUE_SRCS[0]); n.src++; hit++; }
    }
    if (name === TAB.ISSUE && s.getMaxRows() > 1) s.getRange(2, 8, s.getMaxRows() - 1, 1).setDataValidation(SpreadsheetApp.newDataValidation()
        .requireValueInList(ISSUE_SRCS, true).setAllowInvalid(true).setHelpText('출처').build());
    if (hit) n.tabs.push(name);
  });
  return n;
}
function sheet_(name) {
  if (_TM) name = tmName_(name);   // 대의원 테스트 모드: 진짜 장부 탭 대신 「테스트_」 탭으로
  var s = SpreadsheetApp.getActive().getSheetByName(name);
  if (!s && _TM && tmAllowed_(name)) s = tmMake_(name);
  if (!s) throw new Error('시트 탭이 없습니다: ' + name);
  return s;
}
function rows_(name, cols) {
  var s = sheet_(name), last = s.getLastRow();
  if (last < 2) return [];
  return s.getRange(2, 1, last - 1, cols).getValues();
}
// 열 수가 모자란 탭에서도 멈추지 않게, 없는 칸은 빈 값으로 채워 읽습니다 (소식·일정의 새 F·G열용).
function rowsPad_(name, cols) {
  var s = sheet_(name), last = s.getLastRow();
  if (last < 2) return [];
  return s.getRange(2, 1, last - 1, Math.min(cols, s.getMaxColumns())).getValues().map(function (r) {
    while (r.length < cols) r.push('');
    return r;
  });
}
function pending_(v) { return str_(v) === PENDING; }   // 공지 사진에서 읽어 와 아직 확인 안 한 줄
function day_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  return dateOnly_(String(v || '').trim());
}
// v20 블라인드: 날짜 뒤에 시각이 붙은 글자(예전 줄·손으로 적은 줄)는 날짜만 돌려줘요 (yyyy-MM-dd).
//  'YYYY-MM-DD 주'(고충의 받은 주)나 날짜가 아닌 글자는 그대로 둡니다.
//  끝에 Z(세계 표준시)나 +00:00 같은 시간대가 붙은 글자만 한국 날짜로 바꿔요.
function dateOnly_(s) {
  var orig = String(s == null ? '' : s).trim();
  s = orig.replace(/\s+/g, ' ');
  // 「2026년 12월 16일 09:31」 모양도 「2026-12-16 09:31」로 맞춰서 봅니다
  var k = /^(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일\.?\s+(.+)$/.exec(s);
  if (k) s = k[1] + '-' + k[2] + '-' + k[3] + ' ' + k[4];
  // 「9시 31분」 모양은 「9:31」로
  s = s.replace(/(\d{1,2})\s*시(?:\s*(\d{1,2})\s*분)?(?:\s*\d{1,2}\s*초)?/, function (_, h, mi) { return h + ':' + (mi || '00'); });
  // 한국 표준시 표시는 떼고 봅니다
  s = s.replace(/\s*\(?(?:KST|GMT\s*\+0?9:?00)\)?$/i, '');
  var m = /^(\d{4})\s*[-./]\s*(\d{1,2})\s*[-./]\s*(\d{1,2})\.?(?:[ T]+(?:(오전|오후|AM|PM)\s*)?(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?\s*(오전|오후|AM|PM)?|T(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?)\s*(Z|[+-]\d{2}:?\d{2})?$/i.exec(s);
  if (!m) return orig;
  var y = +m[1], mo = +m[2], d = +m[3], pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var hh = +(m[5] != null ? m[5] : m[8]), mi = +(m[6] != null ? m[6] : m[9]), ap = (m[4] || m[7] || '').toUpperCase();
  if ((ap === '오후' || ap === 'PM') && hh < 12) hh += 12;
  if ((ap === '오전' || ap === 'AM') && hh === 12) hh = 0;
  var tz = (m[10] || '').toUpperCase();
  if (tz && tz !== '+09:00' && tz !== '+0900' && mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && hh < 24 && mi < 60) {
    var off = tz === 'Z' ? 0 : (tz.charAt(0) === '-' ? -1 : 1) * (+tz.slice(1, 3) * 60 + +tz.slice(-2));
    var t = new Date(Date.UTC(y, mo - 1, d, hh, mi) - off * 60000);
    if (!isNaN(t.getTime())) return Utilities.formatDate(t, TZ, 'yyyy-MM-dd');
  }
  return y + '-' + pad(mo) + '-' + pad(d);
}
// v20: 처리기록 정렬. 날짜 순, 같은 날이면 시트에 적힌 줄 순서(먼저 적은 것이 앞). 날짜 글자 모양이 달라도 같은 날끼리 줄 순서를 지켜요.
function histCmp_(da, db, ia, ib) { return da < db ? -1 : da > db ? 1 : ia - ib; }
// 날짜 글자를 2026-03-05 형식으로. 2026-3-5 · 2026.3.5 · 2026/3/5 · 2026년 3월 5일 · 3월 5일 · 3/5 · 3.5 (연도 없으면 올해). 못 읽으면 ''.
function normDate_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  var t = str_(v).replace(/\s+/g, ' '), y, m, d, x;
  if ((x = /^(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*일?(?:\s*\(?[월화수목금토일]\)?)?\.?$/.exec(t))) { y = +x[1]; m = +x[2]; d = +x[3]; }
  else if ((x = /^(\d{1,2})\s*[./월]\s*(\d{1,2})\s*일?(?:\s*\(?[월화수목금토일]\)?)?$/.exec(t))) { y = +today_().slice(0, 4); m = +x[1]; d = +x[2]; }
  else return '';
  var dt = new Date(Date.UTC(y, m - 1, d));
  if (m < 1 || m > 12 || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d || y < 2000 || y > 2100) return '';
  return y + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
}
// 예전에 글자로 적은 날짜도 2026-03-05 로 읽어요 (못 읽으면 적힌 그대로)
function dayN_(v) { return normDate_(v) || day_(v); }
function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function todayDate_() { return new Date(today_() + 'T00:00:00+09:00'); }   // 오늘 0시 (시각은 남기지 않음)
// 블라인드 글은 날짜 대신 '그 주 월요일'만 남깁니다 (선거구가 작아서 날짜만으로도 짐작될 수 있음)
function weekOf_(ymd) { var d = new Date(ymd + 'T12:00:00+09:00'), w = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - w); return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }
function str_(v) { return String(v == null ? '' : v).trim(); }
function safe_(s) { return /^[=+\-@\t\r]/.test(s) ? "'" + s : s; }   // 수식으로 해석되지 않게
function nextNum_(s, prefix) {
  var last = s.getLastRow(), max = 0;
  if (last >= 2) s.getRange(2, 1, last - 1, 1).getValues().forEach(function (r) {
    var n = Number(String(r[0]).replace(prefix, '')) || 0;
    if (n > max) max = n;
  });
  return max + 1;
}
function throttle_(key, max) {   // 앱 전체 도배 방지 (10분 단위, 넉넉하게)
  var c = CacheService.getScriptCache(), n = Number(c.get(key) || 0);
  if (n >= max) throw new Error('지금은 요청이 많습니다. 잠시 후 다시 시도해 주세요');
  c.put(key, String(n + 1), 600);
}
function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { return fn(); } finally { lock.releaseLock(); }
}
function hex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function sha256_(text) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text)); }
function code_() {   // 8자리 무작위 코드 (UUID의 난수를 사용)
  var hex = (Utilities.getUuid() + Utilities.getUuid()).replace(/[^0-9a-f]/g, ''), out = '';
  for (var i = 0; out.length < 8 && i + 1 < hex.length; i += 2) {
    var b = parseInt(hex.substr(i, 2), 16);
    if (b < 224) out += CODE_ABC.charAt(b % 32);            // 224 = 32*7, 치우침 없이
  }
  return out.slice(0, 4) + '-' + out.slice(4, 8);
}
function normCode_(c) { return str_(c).toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function normNum_(n) { n = str_(n).toUpperCase().replace(/[^A-Z0-9]/g, ''); return 'G' + n.replace(/^G/, ''); }

// ==============================================================
//  선거구 입장 코드와 자리
// ==============================================================
// 「설정」 탭 B1에 적은 코드를 아는 사람만 앱을 보고 쓸 수 있습니다. 모두 같은 코드라 누구인지는 알 수 없습니다.
// 코드가 새면 B1을 바꾸고 카톡방에 새 코드를 공지하세요. 바꾸는 즉시 모든 휴대폰이 새 코드를 다시 넣어야 합니다.
// 「설정」 B1~B11을 한 번에 읽어 이번 요청 동안 씁니다 (요청마다 시트를 여러 번 읽지 않게)
var _set = null;
function set_(a1) {
  if (!_set) { var s = SpreadsheetApp.getActive().getSheetByName(TAB.SETTINGS); _set = s ? s.getRange(1, 2, 11, 1).getValues().map(function (r) { return r[0]; }) : []; }
  var m = /^B(\d+)$/.exec(a1), i = m ? Number(m[1]) - 1 : -1;
  return i >= 0 && i < _set.length ? _set[i] : '';
}
function gateCode_() { return normGate_(set_(CELL.GATE)); }
function normGate_(v) { return str_(v).toUpperCase().replace(/\s+/g, ''); }
// 입장 코드만 확인합니다 (자리는 잡지 않음). 맞으면 지금의 입장 코드를 돌려줍니다.
function gateOnly_(key) {
  var code = str_(key).split('|')[0];
  var want = gateCode_(), c = CacheService.getScriptCache();
  if (isTest_(key)) return want;                     // 대표 테스트 코드 (B1과 따로)
  if (want) {                                          // 비워 두면 코드 없이 열림
    if (Number(c.get('gate_fail') || 0) >= LIMIT.gateFailAll) throw new Error('잠시 후 다시 시도해 주세요');
    if (normGate_(code) !== want) {
      if (code) c.put('gate_fail', String(Number(c.get('gate_fail') || 0) + 1), 600);
      throw new Error('NEED_CODE');
    }
  }
  return want;
}
// key = '입장코드|휴대폰번호'. 코드가 맞으면, 선거구 인원수(「설정」 B2)만큼의 자리 안에서 휴대폰을 받아 줍니다.
function gate_(key) {
  var token = seatKey_(str_(key).split('|')[1]);
  var want = gateOnly_(key);
  if (isTest_(key)) return;                          // 테스트 모드는 자리를 쓰지 않음
  seat_(token, want);
}
// 자리 코드(휴대폰마다 무작위 8자리)는 그대로 저장하지 않고 지문(해시)만 남깁니다.
function seatKey_(t) {
  t = normCode_(t);
  if (!/^[A-HJ-NP-Z2-9]{8}$/.test(t)) return '';
  return sha256_('seat8:' + t).slice(0, 24);
}
function cap_() { return Number(set_(CELL.CAP)) || 0; }
function seat_(token, want) {
  var cap = cap_();
  if (!cap) return;
  if (!token) throw new Error('FULL');
  var c = CacheService.getScriptCache(), list = JSON.parse(c.get('seats') || 'null');
  if (list && list.indexOf(token) >= 0) return;
  withLock_(function () {
    var props = PropertiesService.getScriptProperties(), s = sheet_(TAB.SEATS);
    if (props.getProperty('seatCode') !== want) {    // 입장 코드를 바꾸면 자리를 모두 비움
      if (s.getLastRow() >= 2) s.getRange(2, 1, s.getLastRow() - 1, 3).clearContent();
      props.setProperty('seatCode', want);
      waitClear_();
    }
    var last = s.getLastRow(), rows = last >= 2 ? s.getRange(2, 1, last - 1, 3).getValues() : [];
    var have = rows.map(function (r) { return str_(r[0]); }).filter(String);
    if (have.indexOf(token) < 0) {
      var d = weekDate_();   // 날짜는 그 주 월요일로만 (언제 들어왔는지 짐작 못 하게)
      if (have.length >= cap) {
        // 자리가 다 찼으면 정한 기간(기본 90일) 넘게 안 연 자리 중 가장 오래된 것을 넘겨줌. '끔'이면 넘겨주지 않음
        var idle = idleDays_(), old = -1, oldT = d.getTime() - idle * 864e5;
        if (idle > 0) rows.forEach(function (r, i) { if (str_(r[0]) && r[2] instanceof Date && r[2].getTime() < oldT) { oldT = r[2].getTime(); old = i; } });
        if (old < 0) waitAdd_(token);   // 넘겨줄 자리도 없으면 '대기' (대의원이 승인하면 들어옴)
        have[have.indexOf(str_(rows[old][0]))] = token;
        s.getRange(old + 2, 1, 1, 3).setValues([[token, d, d]]);
      } else { s.appendRow([token, d, d]); have.push(token); hideOrder_(s); }
      waitDrop_(token);
    }
    c.put('seats', JSON.stringify(have), 600);
  });
}
function clearSeats_(keep) {
  withLock_(function () {
    var s = sheet_(TAB.SEATS), last = s.getLastRow();
    if (last >= 2) {
      var rows = s.getRange(2, 1, last - 1, 3).getValues().filter(function (r) { return str_(r[0]) && keep(r); });
      s.getRange(2, 1, last - 1, 3).clearContent();
      if (rows.length) s.getRange(2, 1, rows.length, 3).setValues(rows);
    }
    CacheService.getScriptCache().remove('seats');
  });
}
function 오래된자리비우기() {
  var days = idleDays_() || LIMIT.seatIdleDays, t = todayDate_().getTime() - days * 864e5, before = rows_(TAB.SEATS, 3).filter(function (r) { return str_(r[0]); }).length;
  clearSeats_(function (r) { return r[2] instanceof Date && r[2].getTime() >= t; });
  var after = rows_(TAB.SEATS, 3).filter(function (r) { return str_(r[0]); }).length;
  SpreadsheetApp.getUi().alert((before - after) + '자리를 비웠어요. (' + days + '일 넘게 앱을 열지 않은 휴대폰. 누구 자리인지는 남지 않아요)\n비운 자리의 주인이 다시 앱을 열면, 자리가 남아 있을 때 같은 자리로 다시 들어와요.');
}
function 자리모두비우기() {
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('자리를 모두 비울까요?', '모두가 다음에 앱을 열 때 다시 자리를 잡습니다. 먼저 연 순서대로 인원수만큼 들어옵니다. 다른 사람이 쓰던 링크가 의심되면 입장 코드도 함께 바꾸세요.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  clearSeats_(function () { return false; }); waitClear_();
  ui.alert('자리를 모두 비웠습니다.');
}

// ==============================================================
//  참여 수 (휴대폰마다 무작위 번호, 하루 한 번)
// ==============================================================
// 고충·안건·댓글에는 이 번호를 보내지 않으므로 글과 연결되지 않습니다. 결과는 「홈」 탭에 숫자로 보입니다.
function ping(key) {
  gate_(key);
  if (isTest_(key)) return false;
  var token = seatKey_(str_(key).split('|')[1]);
  if (!token) return false;
  throttle_('rate_p', LIMIT.ping);
  var d = weekDate_();
  return withLock_(function () {
    var s = sheet_(TAB.SEATS), last = s.getLastRow();
    if (last >= 2) {
      var v = s.getRange(2, 1, last - 1, 1).getValues();
      for (var i = 0; i < v.length; i++) if (str_(v[i][0]) === token) { s.getRange(i + 2, 3).setValue(d); return true; }
    }
    return false;
  });
}
function joined_() {
  var r = rows_(TAB.SEATS, 3).filter(function (x) { return str_(x[0]); }), t = todayDate_().getTime();
  var since = function (n) { return r.filter(function (x) { return x[2] instanceof Date && x[2].getTime() >= t - n * 864e5; }).length; };
  var total = cap_();
  return { all: r.length, week: since(6), month: since(29), total: total, of: total ? ' / ' + total + '명' : '대' };
}

// ==============================================================
//  공개 데이터 (앱 첫 화면에 보이는 것)
// ==============================================================
// 읽기 결과를 60초 동안 서버 캐시에 담아 둡니다. 앱에서 글·댓글·공감·관리를 하면 바로 새로 만들어요 (시트에서 직접 고친 건 1분 안에 보임).
function bump_() { if (_TM) return; try { CacheService.getScriptCache().put('dver', Date.now().toString(36) + Math.random().toString(36).slice(2, 8), SIX_HOURS); } catch (e) {} }
function getData(key) {
  gate_(key);
  blindCleanMaybe_();   // v20: 하루 한 번, 오래된 차단용 표식과 오래 다시 등록하지 않은 알림 주소를 정리
  var test = isTest_(key), c = CacheService.getScriptCache(), k = 'dat' + (test ? 'T' : 'N') + (c.get('dver') || '0'), hit = c.get(k);
  if (hit) return hit;
  var out = data_(test);
  if (out.length < 95000) try { c.put(k, out, 60); } catch (e) {}
  if (!test) try { pushCheck_(); } catch (e) {}
  return out;
}
// adm=true: 대의원 모드용 (숨긴 댓글·검토 대기 안건·확인 대기 공지까지, 표시만 붙여서). 조합원 응답(getData)에는 절대 안 씀
function data_(test, adm) {
  var griev = rowsT_(TAB.GRIEV, 13, test);

  // 처리기록 → 안건별 타임라인 (단계는 마지막 기록 기준)
  var hist = {};
  rows_(TAB.HIST, 4).forEach(function (r, k) {
    var id = str_(r[0]).toUpperCase(), st = str_(r[2]);
    if (!id || ALL_STAGES.indexOf(st) < 0) return;
    (hist[id] = hist[id] || []).push({ date: day_(r[1]), stage: st, note: str_(r[3]), k: k });
  });

  // 대의원대회 기록 (카톡 투표 결과 + 대의원 실제 투표)
  var meets = rows_(TAB.MEET, 10).filter(function (r) { return str_(r[0]) && str_(r[2]); }).map(function (r) {
    return { id: str_(r[0]), date: dayN_(r[1]), title: str_(r[2]), desc: str_(r[3]),
      issueId: str_(r[4]).toUpperCase(), poll: str_(r[5]), pollResult: str_(r[6]), major: str_(r[7]),
      myVote: str_(r[8]), result: str_(r[9]) };
  });

  // 댓글 (숨김이거나 신고가 쌓인 것은 빼고)
  var cms = {};
  rowsT_(TAB.COMMENT, 8, test).forEach(function (r) {
    var id = str_(r[1]).toUpperCase(), hid = str_(r[4]) === '숨김' || (Number(r[5]) || 0) >= HIDE_REPORTS;
    if (!str_(r[0]) || !id || !str_(r[3]) || str_(r[4]) === DELETED) return;
    if (hid && !adm) return;
    var o = { id: str_(r[0]).toUpperCase(), date: day_(r[2]), body: str_(r[3]), parent: str_(r[6]).toUpperCase() };
    if (str_(r[7]) === ADM_NAME) o.by = ADM_NAME;
    if (adm) { o.hid = hid ? 1 : 0; o.rep = Number(r[5]) || 0; }
    (cms[id] = cms[id] || []).push(o);
  });

  var issues = rowsT_(TAB.ISSUE, 8, test).filter(function (r) {
    return str_(r[0]) && str_(r[3]) && (adm ? ISSUE_STATES.indexOf(str_(r[5]) || '검토 대기') >= 0 : str_(r[5]) === '공개');
  }).map(function (r) {
    var id = str_(r[0]).toUpperCase();
    var h = (hist[id] || []).sort(function (a, b) { return histCmp_(a.date, b.date, a.k, b.k); }).map(function (x) { return { date: x.date, stage: x.stage, note: x.note }; });
    return {
      id: id, date: day_(r[1]), cat: str_(r[2]) || '기타', title: str_(r[3]), body: str_(r[4]),
      likes: Number(r[6]) || 0, src: srcName_(r[7]),
      history: h, stage: h.length ? h[h.length - 1].stage : '접수',
      comments: cms[id] || [],
      meets: meets.filter(function (m) { return m.issueId === id; }),
      state: adm ? (str_(r[5]) || '검토 대기') : undefined
    };
  });

  // 소식·일정: F열이 '확인 대기'인 줄(공지 사진에서 읽어 온 것)은 대의원이 공개로 바꿀 때까지 보내지 않습니다. 비어 있으면 공개.
  var events = rowsPad_(TAB.EVENT, 9).map(function (r, i) { r.row = i + 2; return r; }).filter(function (r) { return str_(r[0]) && day_(r[2]) && (adm || !pending_(r[5])); }).map(function (r) {
    var o = { title: str_(r[0]), kind: str_(r[1]) || '기타', date: dayN_(r[2]), end: dayN_(r[3]), note: str_(r[4]) }, pp = popOf_(r[7], r[8]);
    if (pp) o.pop = pp;
    if (adm) { o.row = r.row; o.pend = pending_(r[5]) ? 1 : 0; }
    return o;
  });
  var news = rowsPad_(TAB.NEWS, 9).map(function (r, i) { r.row = i + 2; return r; }).filter(function (r) { return str_(r[2]) && (adm || !pending_(r[5])); }).map(function (r) {
    var o = { date: dayN_(r[0]), kind: str_(r[1]) || '공지', title: str_(r[2]), body: str_(r[3]), pin: str_(r[4]) === '예' }, pp = popOf_(r[7], r[8]);
    if (pp) o.pop = pp;
    if (adm) { o.row = r.row; o.pend = pending_(r[5]) ? 1 : 0; }
    return o;
  });

  var url = '';
  try { url = ScriptApp.getService().getUrl(); } catch (e) {}
  return JSON.stringify({ today: today_(), url: url, test: !!test, dist: distName_(), adm: adm ? 1 : undefined,
    report: report_(griev, hist, meets), issues: issues, meets: meets, events: events, news: news, meals: mealPub_(), plans: prodPub_() });
}

// 이달의 숫자 (건수만, 내용 없음)
function small_(n) { return n < SMALL ? -1 : n; }   // -1 = 3건 미만
function report_(griev, hist, meets) {
  var month = today_().slice(0, 7), doneMonth = 0;
  var lm = new Date(month + '-15T12:00:00+09:00'); lm.setUTCMonth(lm.getUTCMonth() - 1);
  var prev = Utilities.formatDate(lm, TZ, 'yyyy-MM');
  Object.keys(hist).forEach(function (id) {
    hist[id].forEach(function (h) { if (h.stage === '반영 완료' && h.date.slice(0, 7) === month) doneMonth++; });
  });
  var voted = meets.filter(function (m) { return m.myVote && m.major; });
  return {
    month: month,
    prev: prev,
    gPrev: small_(griev.filter(function (r) { return str_(r[0]) && str_(r[12]) !== DELETED && day_(r[1]).slice(0, 7) === prev; }).length),
    // 답변율은 이번 달 이전에 받은 글만 계산 (새 글이 들어온 날을 숫자 변화로 알 수 없게)
    gOld: griev.filter(function (r) { return str_(r[0]) && str_(r[12]) !== DELETED && day_(r[1]).slice(0, 7) < month; }).length,
    gOldDone: griev.filter(function (r) { return str_(r[0]) && str_(r[12]) !== DELETED && day_(r[1]).slice(0, 7) < month && str_(r[7]) === '답변 완료'; }).length,
    doneMonth: doneMonth,
    meetAll: voted.length,
    meetSame: voted.filter(function (m) { return m.myVote === m.major; }).length
  };
}

// ==============================================================
//  블라인드 라인 (고충)
// ==============================================================
function submitGrievance(key, form) {
  gate_(key); notBlocked_(key);
  var kind = KINDS.indexOf(str_(form && form.kind)) >= 0 ? str_(form.kind) : '고충';
  var cat = kind === '대의원에게' ? '-' : (CATS.indexOf(str_(form.cat)) >= 0 ? str_(form.cat) : '기타');
  var title = str_(form && form.title).slice(0, 60), body = str_(form && form.body).slice(0, 2000);
  if (!title || body.length < 5) throw new Error('요약과 내용을 적어 주세요');
  throttle_('rate_g', LIMIT.grievance);
  var code = code_();
  var num = withLock_(function () {
    var s = sheet_(TAB.GRIEV), n = nextNum_(s, 'G');
    var t = isTest_(key);
    s.appendRow(['G' + n, weekOf_(today_()) + ' 주', kind, cat, safe_((t ? '[테스트] ' : '') + title), safe_(body), code, '접수', '', '', '', t ? TEST_MARK : '']);
    if (t) testHead_(s, TAB.GRIEV);
    return 'G' + n;
  });
  return { num: num, code: code };
}

// 보낸 사람만: 번호 + 코드가 맞을 때만 단계와 답변을 돌려줍니다. 번호마다 5번 틀리면 6시간 잠깁니다.
function checkGrievance(key, num, code) {
  gate_(key);
  throttle_('rate_c', LIMIT.checkGrievance);
  num = normNum_(num); code = normCode_(code);
  var c = CacheService.getScriptCache(), fk = 'fail_' + num, fails = Number(c.get(fk) || 0);
  if (fails >= MAX_FAIL) throw new Error('여러 번 틀려서 이 번호는 잠시 잠겼습니다. 몇 시간 뒤 다시 시도해 주세요');
  var r = code.length !== 8 ? null : rows_(TAB.GRIEV, 11).filter(function (x) {
    return str_(x[0]).toUpperCase() === num && normCode_(x[6]) === code;
  })[0];
  if (!r) { c.put(fk, String(fails + 1), SIX_HOURS); throw new Error('번호나 확인코드가 맞지 않습니다'); }
  var link = str_(r[9]).toUpperCase(), linked = null;
  if (link) {
    var is = rows_(TAB.ISSUE, 6).filter(function (x) { return str_(x[0]).toUpperCase() === link && str_(x[5]) === '공개'; })[0];
    if (is) linked = { id: link, title: str_(is[3]) };
  }
  return { num: num, date: day_(r[1]).replace(/\s*주$/, ''), week: true, kind: str_(r[2]), stage: Math.max(0, G_STAGES.indexOf(str_(r[7]))),
    reply: str_(r[8]), linked: linked };
}

// ==============================================================
//  공개 라인 (안건 · 공감 · 댓글)
// ==============================================================
function submitIssue(key, form) {
  gate_(key); notBlocked_(key);
  var cat = CATS.indexOf(str_(form && form.cat)) >= 0 ? str_(form.cat) : '기타';
  var title = str_(form && form.title).slice(0, 60), body = str_(form && form.body).slice(0, 2000);
  if (!title || body.length < 5) throw new Error('제목과 내용을 적어 주세요');
  throttle_('rate_i', LIMIT.issue);
  return withLock_(function () {
    var s = sheet_(TAB.ISSUE), n = nextNum_(s, 'A');
    var t = isTest_(key);   // 테스트 안건은 바로 '공개' (테스트 모드에서만 보임)
    s.appendRow(['A' + n, today_(), cat, safe_((t ? '[테스트] ' : '') + title), safe_(body), t ? '공개' : '검토 대기', 0, ISSUE_SRCS[0], ref_(key, 'A' + n), t ? TEST_MARK : '']);
    refHead_(s, 9);
    if (t) testHead_(s, TAB.ISSUE);
    return 'A' + n;
  });
}

function publicIssue_(id, test) {
  return rowsT_(TAB.ISSUE, 6, test).some(function (r) { return str_(r[0]).toUpperCase() === id && str_(r[5]) === '공개'; });
}

function likeIssue(key, id, undo) {
  gate_(key); notBlocked_(key);
  id = str_(id).toUpperCase();
  throttle_('rate_l', LIMIT.like);
  return withLock_(function () {
    var s = sheet_(TAB.ISSUE), last = s.getLastRow();
    if (last < 2) return 0;
    var t = isTest_(key), v = s.getRange(2, 1, last - 1, 10).getValues();
    for (var i = 0; i < v.length; i++) if (str_(v[i][0]).toUpperCase() === id && str_(v[i][5]) === '공개') {
      var tr = isTestRow_(v[i], TAB.ISSUE);
      if (tr && !t) return 0;
      var n = Math.max(0, (Number(v[i][6]) || 0) + (undo ? -1 : 1));
      if (t && !tr) return n;   // 테스트 모드에서 진짜 안건 공감은 숫자를 바꾸지 않음
      s.getRange(i + 2, 7).setValue(n);
      if (!t && n !== (Number(v[i][6]) || 0)) likeMonth_(undo ? -1 : 1);   // 이번 달 공감 수 (진짜 안건만, 합계만 남김)
      return n;
    }
    return 0;
  });
}
// 달마다 공감 수 합계만 스크립트 속성 likesM 에 남겨요 (누가·어느 안건인지는 남기지 않음). 최근 3달만 보관.
function likeMonth_(d) {
  var p = PropertiesService.getScriptProperties(), m = today_().slice(0, 7), o;
  try { o = JSON.parse(p.getProperty('likesM') || '{}'); } catch (e) { o = {}; }
  o[m] = Math.max(0, (Number(o[m]) || 0) + d);
  Object.keys(o).sort().slice(0, -3).forEach(function (k) { delete o[k]; });
  p.setProperty('likesM', JSON.stringify(o));
}
function monthOf_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM');
  var m = /(\d{4})-(\d{2})/.exec(str_(v)); return m ? m[1] + '-' + m[2] : '';
}
// 대의원 모드 '한눈에' 참여 현황: 집계 숫자만 (자리별·사람별·자리와 글을 잇는 정보는 만들지 않음). 테스트 기록은 뺌.
function activity_(j, g, is, cm) {
  var cur = today_().slice(0, 7), y = Number(cur.slice(0, 4)), mo = Number(cur.slice(5, 7)) - 1;
  var prev = mo === 0 ? (y - 1) + '-12' : y + '-' + (mo < 10 ? '0' : '') + mo;
  var cnt = function (rows, col, m) { return rows.filter(function (r) { return monthOf_(r[col]) === m; }).length; };
  var lk = {}; try { lk = JSON.parse(PropertiesService.getScriptProperties().getProperty('likesM') || '{}'); } catch (e) {}
  var pub = is.filter(function (r) { return str_(r[5]) === '공개'; });
  var ccount = {};
  cm.forEach(function (r) { if (str_(r[4]) !== '숨김' && str_(r[4]) !== DELETED && (Number(r[5]) || 0) < HIDE_REPORTS) { var k = str_(r[1]).toUpperCase(); ccount[k] = (ccount[k] || 0) + 1; } });
  var top = pub.map(function (r) { var id = str_(r[0]).toUpperCase(); return { id: id, title: str_(r[3]), likes: Number(r[6]) || 0, comments: ccount[id] || 0 }; })
    .filter(function (x) { return x.likes + x.comments > 0; })
    .sort(function (a, b) { return (b.likes + b.comments) - (a.likes + a.comments) || b.likes - a.likes; }).slice(0, 3);
  return {
    seats: { all: j.all, cap: j.total, d7: j.week, d30: j.month, often: j.week, some: Math.max(0, j.month - j.week), rare: Math.max(0, j.all - j.month) },
    month: cur, prev: prev,
    griev: [cnt(g, 1, cur), cnt(g, 1, prev)], issues: [cnt(is, 1, cur), cnt(is, 1, prev)], comments: [cnt(cm, 2, cur), cnt(cm, 2, prev)],
    likes: [lk[cur] == null ? null : Number(lk[cur]), lk[prev] == null ? null : Number(lk[prev])],
    top: top
  };
}

function addComment(key, issueId, body, parentId) {
  gate_(key); notBlocked_(key);
  issueId = str_(issueId).toUpperCase(); body = str_(body).slice(0, 500); parentId = str_(parentId).toUpperCase();
  if (body.length < 2) throw new Error('댓글을 적어 주세요');
  var t = isTest_(key);
  if (!publicIssue_(issueId, t)) throw new Error('공개된 안건이 아닙니다');
  throttle_('rate_m', LIMIT.comment);
  return withLock_(function () {
    var s = sheet_(TAB.COMMENT), n = nextNum_(s, 'C');
    if (parentId) {   // 답글은 한 단계만: 답글에 단 답글은 원래 댓글 아래로
      var p = rowsT_(TAB.COMMENT, 7, t).filter(function (r) { return str_(r[0]).toUpperCase() === parentId; })[0];
      if (!p || str_(p[1]).toUpperCase() !== issueId) throw new Error('답글을 달 댓글이 없습니다');
      if (str_(p[6])) parentId = str_(p[6]).toUpperCase();
    }
    s.appendRow(['C' + n, issueId, today_(), safe_((t ? '[테스트] ' : '') + body), '예', 0, parentId, ref_(key, 'C' + n), t ? TEST_MARK : '']);
    refHead_(s, 8);
    if (t) testHead_(s, TAB.COMMENT);
    return 'C' + n;
  });
}

function reportComment(key, id) {
  gate_(key); notBlocked_(key);
  id = str_(id).toUpperCase();
  throttle_('rate_r', LIMIT.report);
  return withLock_(function () {
    var s = sheet_(TAB.COMMENT), last = s.getLastRow();
    if (last < 2) return false;
    var t = isTest_(key), v = s.getRange(2, 1, last - 1, 9).getValues();
    for (var i = 0; i < v.length; i++) if (str_(v[i][0]).toUpperCase() === id) {
      var tr = isTestRow_(v[i], TAB.COMMENT);
      if (tr && !t) return false;
      if (t && !tr) return true;   // 테스트 모드에서 진짜 댓글 신고는 숫자를 바꾸지 않음
      s.getRange(i + 2, 6).setValue((Number(v[i][5]) || 0) + 1);
      return true;
    }
    return false;
  });
}

// 선거구 이름만 돌려줍니다 (입장 코드 전 화면에도 이름이 보이게). 코드·데이터는 나가지 않습니다.
function getMeta() { return JSON.stringify({ dist: distName_() }); }

// ===== 선거구 이름 =====
// 「설정」 B10에 선거구 이름을 적으면 앱 제목·안내 문구·알림에 그 이름이 쓰입니다. 비어 있으면 '8선거구'.
function distName_() {
  var s = SpreadsheetApp.getActive().getSheetByName(TAB.SETTINGS);
  var n = s ? str_(s.getRange(CELL.DIST).getValue()).replace(/\s+/g, ' ').trim().slice(0, 30) : '';
  return n || '8선거구';
}
function escHtml_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }

// ==============================================================
//  기록 복구 (휴대폰을 바꿀 때 '보낸 글 목록'을 되찾기)
// ==============================================================
// 휴대폰이 복구 코드로 기록을 잠가서(암호화) 보내면, 여기서는 그 잠긴 덩어리만 맡아 둡니다.
// - id: 복구 코드에서 만든 64자리 표식. 시트에는 이것조차 그대로 두지 않고 한 번 더 지문(해시)으로 바꿔 둡니다.
// - blob: 잠긴 기록. 서버에는 열쇠가 없어서 풀 수 없습니다.
// 기록을 되찾을 때(loadBackup)는 입장 코드만 확인하고 자리는 잡지 않습니다(자리가 다 찼어도 되찾을 수 있게).
var BACKUP_HEAD = ['열쇠 지문', '암호화된 기록', '마지막 저장 (주)', '비밀번호 확인값 (해시)', '예전 링크 사용'];

function backupId_(id) {
  id = str_(id);
  if (!/^[0-9a-f]{64}$/.test(id)) throw new Error('잘못된 요청입니다');
  return sha256_('bk:' + id);
}
function devKey_(key) { return seatKey_(str_(key).split('|')[1]) || 'none'; }
function backupSheet_(create) {
  var ss = SpreadsheetApp.getActive(), s = ss.getSheetByName(TAB.BACKUP);
  if (!s && create) {
    s = ss.insertSheet(TAB.BACKUP);
    s.getRange(1, 1, 1, 5).setValues([BACKUP_HEAD]).setFontWeight('bold');
    s.setFrozenRows(1);
    s.hideSheet();
  }
  return s;
}

// proof: 휴대폰이 비밀번호로 만든 '확인값'(64자). 서버는 그 해시만 둡니다. 비밀번호 자체는 오지 않습니다.
function proofHash_(p) { p = str_(p); if (!/^[0-9a-f]{64}$/.test(p)) return ''; return sha256_('pf:' + p); }
function bkHeads_(s) { if (!str_(s.getRange(1, 4).getValue())) s.getRange(1, 4, 1, 2).setValues([[BACKUP_HEAD[3], BACKUP_HEAD[4]]]); }
function saveBackup(key, id, blob, proof) {
  gate_(key);
  var fp = backupId_(id), ph = proofHash_(proof);
  blob = typeof blob === 'string' ? blob : '';
  if (!blob || blob.length > LIMIT.backupBlobMax || !/^[A-Za-z0-9_-]+$/.test(blob)) throw new Error('잘못된 요청입니다');
  throttle_('bks_' + devKey_(key), LIMIT.backupSaveDevice);
  throttle_('rate_bs', LIMIT.backupSaveAll);
  var d = weekDate_();
  return withLock_(function () {
    var s = backupSheet_(true), last = s.getLastRow(), found = false;
    bkHeads_(s);
    if (last >= 2) {
      var v = s.getRange(2, 1, last - 1, 4).getValues();
      for (var i = 0; i < v.length; i++) if (str_(v[i][0]) === fp) {
        var have = str_(v[i][3]);
        // 비밀번호가 정해진 기록은 같은 비밀번호로만 덮어쓸 수 있어요 (링크만 가진 사람이 바꿔치기 못 하게)
        if (have && have !== ph) throw new Error('PIN_MISMATCH');
        s.getRange(i + 2, 2, 1, 3).setValues([["'" + blob, d, "'" + (have || ph)]]);
        found = true;
        break;
      }
    }
    if (!found) { s.appendRow(["'" + fp, "'" + blob, d, "'" + ph, '', isTest_(key) ? TEST_MARK : '']); if (isTest_(key)) testHead_(s, TAB.BACKUP); }
    pruneBackups_(s);
    return true;
  });
}

// 틀린 비밀번호는 기록마다 셉니다: 5번 틀릴 때마다 잠금 10분 → 1시간 → 6시간 → 24시간.
var PIN_LOCKS = [10, 60, 360, 1440];
function loadBackup(key, id, proof) {
  gateOnly_(key);                                     // 입장 코드만 확인 (자리는 잡지 않음)
  var fp = backupId_(id), ph = proofHash_(proof);
  throttle_('rate_bl', LIMIT.backupLoadAll);
  var c = CacheService.getScriptCache(), fk = 'bkf_' + devKey_(key);
  var fails = Number(c.get(fk) || 0), all = Number(c.get('bkf_all') || 0);
  if (fails >= LIMIT.backupMissDevice || all >= LIMIT.backupMissAll)
    throw new Error('여러 번 맞지 않아서 잠시 잠겼어요. 몇 시간 뒤 다시 시도해 주세요');
  return withLock_(function () {
    var s = backupSheet_(false), last = s ? s.getLastRow() : 0;
    if (last >= 2) {
      var v = s.getRange(2, 1, last - 1, 5).getValues();
      for (var i = 0; i < v.length; i++) if (str_(v[i][0]) === fp && str_(v[i][1])) {
        var have = str_(v[i][3]), props = PropertiesService.getScriptProperties(), lk = 'bkl_' + fp.slice(0, 24);
        var st = JSON.parse(props.getProperty(lk) || '{"n":0,"l":0,"u":0}'), now = Date.now();
        if (st.u > now) throw new Error('PINLOCK:' + Math.ceil((st.u - now) / 60000));
        if (have) {
          if (!ph) throw new Error('NEED_PIN');
          if (ph !== have) {
            st.n++;
            if (st.n % 5 === 0) { st.u = now + PIN_LOCKS[Math.min(st.l, PIN_LOCKS.length - 1)] * 60000; st.l++; }
            props.setProperty(lk, JSON.stringify(st));
            if (st.u > now) throw new Error('PINLOCK:' + Math.ceil((st.u - now) / 60000));
            throw new Error('PIN_WRONG:' + (5 - st.n % 5));
          }
          if (st.n || st.l) props.deleteProperty(lk);
          return str_(v[i][1]);
        }
        // 비밀번호 없이 저장된 예전 기록: 한 번만 열어 주고, 그 뒤에는 비밀번호를 정해 다시 저장해야 해요.
        if (str_(v[i][4])) throw new Error('LEGACY_USED');
        s.getRange(i + 2, 5).setValue('사용함');
        return str_(v[i][1]);
      }
    }
    c.put(fk, String(fails + 1), SIX_HOURS);
    c.put('bkf_all', String(all + 1), 600);
    throw new Error('복구 링크가 맞지 않아요');
  });
}

// 오래 저장이 없던 맡긴 기록을 하루에 한 번만 정리합니다 (잠금 안에서 부름).
function pruneBackups_(s) {
  var props = PropertiesService.getScriptProperties(), today = today_();
  if (props.getProperty('bkPruned') === today) return;
  props.setProperty('bkPruned', today);
  var last = s.getLastRow();
  if (last < 2) return;
  var limit = todayDate_().getTime() - LIMIT.backupKeepDays * 864e5;
  var rows = s.getRange(2, 1, last - 1, 6).getValues();
  var keep = rows.filter(function (r) { return str_(r[0]) && !(r[2] instanceof Date && r[2].getTime() < limit); });
  if (keep.length === rows.length) return;
  s.getRange(2, 1, last - 1, 6).clearContent();
  if (keep.length) s.getRange(2, 1, keep.length, 6).setValues(keep.map(function (r) { return ["'" + str_(r[0]), "'" + str_(r[1]), r[2], "'" + str_(r[3]), str_(r[4]), str_(r[5])]; }));
}

// ==============================================================
//  대의원 알림 (주 1회 메일)
// ==============================================================
// 선거구가 작아서 새 글이 들어온 날만 알아도 글쓴이를 짐작할 수 있습니다. 그래서 월요일 아침에 한 주 치 건수만 모아 보냅니다.
// 처음 한 번: 메뉴 [소통창구 관리] → [월요일 아침 알림 켜기] → 권한 허용. (알림은 켠 사람의 메일로 갑니다)
function 알림켜기() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'dailyDigest') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('dailyDigest').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(7).inTimezone(TZ).create();
  dailyDigest(true);
}

function dailyDigest(force) {
  var props = PropertiesService.getScriptProperties();
  var lastG = Number(props.getProperty('seenG') || 0);
  var griev = rowsT_(TAB.GRIEV, 13, false);
  var newG = griev.length - lastG;
  var waitG = griev.filter(function (r) { return str_(r[0]) && str_(r[12]) !== DELETED && str_(r[7]) !== '답변 완료'; }).length;
  var pending = rowsT_(TAB.ISSUE, 6, false).filter(function (r) { return str_(r[0]) && str_(r[5]) === '검토 대기'; }).length;
  var reported = rowsT_(TAB.COMMENT, 7, false).filter(function (r) { return str_(r[4]) !== '숨김' && str_(r[4]) !== DELETED && (Number(r[5]) || 0) > 0; }).length;
  props.setProperty('seenG', String(griev.length));
  var j = joined_();
  if (!force && newG <= 0 && pending === 0 && reported === 0) return;
  var url = SpreadsheetApp.getActive().getUrl();
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), '[' + distName_() + ' 소통창구] 확인할 것 ' + (Math.max(newG, 0) + pending + reported) + '건',
    '지난주 새로 들어온 고충·바라는 점: ' + Math.max(newG, 0) + '건 (답변 안 한 것 전체 ' + waitG + '건)\n' +
    '공개 승인을 기다리는 안건 제안: ' + pending + '건\n' +
    '신고가 들어온 댓글: ' + reported + '건\n' +
    '참여: 전체 ' + j.all + j.of + ' · 최근 7일 ' + j.week + j.of + '\n\n' +
    '안건 장부 열기: ' + url + '\n\n(내용은 메일에 담지 않습니다. 시트에서 확인하세요.)');
}

// ==============================================================
//  시트 메뉴
// ==============================================================
function onOpen() {
  SpreadsheetApp.getUi().createMenu('소통창구 관리')
    .addItem('시트 보기 좋게 정리하기', 'setupSheet')
    .addItem('처음 설정 (선거구 이름·총원·입장 코드)', '처음설정')
    .addItem('사용법 보기', '사용법보기')
    .addItem('홈(관리판) 보기', '홈보기')
    .addSeparator()
    .addItem('카톡 공지 문구 만들기', '카톡문구')
    .addItem('인수인계 정리 탭 만들기', '인수인계')
    .addSeparator()
    .addItem('오래 안 쓴 자리 정리', '오래된자리비우기')
    .addItem('입장 자리 모두 비우기', '자리모두비우기')
    .addItem('자리 차단 (글 번호로)', '자리차단')
    .addItem('차단 풀기', '차단풀기')
    .addItem('입장 코드 바꾸고 모두 다시 입장', '코드바꾸고모두재입장')
    .addSeparator()
    .addItem('테스트 기록 모두 지우기', '테스트기록모두지우기')
    .addItem('테스트 코드 새로 만들기', '테스트코드새로만들기')
    .addSeparator()
    .addItem('대의원 코드 보기', '대의원코드보기')
    .addItem('대의원 코드 새로 만들기', '대의원코드새로만들기')
    .addSeparator()
    .addItem('월요일 아침 알림 켜기', '알림켜기')
    .addSeparator()
    .addItem('공지 사진 지금 읽기', 'importNoticeImages')
    .addItem('공지 사진 자동 읽기 켜기/끄기', '공지자동읽기')
    .addItem('공지 넣기 폴더 열기', '공지폴더열기')
    .addItem('공지 읽기 기록 보기', '공지읽기기록보기')
    .addToUi();
}
function 사용법보기() { goTab_(TAB.HELP); }
function 홈보기() { goTab_(TAB.HOME); }
function goTab_(name) {
  var ss = SpreadsheetApp.getActive(), s = ss.getSheetByName(name);
  if (!s) { setupSheet(); s = ss.getSheetByName(name); }
  if (s) ss.setActiveSheet(s);
}

function appUrl_() { try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; } }

// ----- 카톡 공지 문구 -----
function kakaoTexts_() {
  var props = PropertiesService.getScriptProperties();
  var told = JSON.parse(props.getProperty('toldG') || '[]');
  var url = appUrl_(), today = today_(), out = [];
  var griev = rowsT_(TAB.GRIEV, 11, false);
  var done = griev.filter(function (r) { return str_(r[7]) === '답변 완료' && told.indexOf(str_(r[0])) < 0; })
    .map(function (r) { return str_(r[0]); });
  if (done.length) out.push({ key: 'done', title: '답변 완료 번호', nums: done,
    text: '[' + distName_() + ' 소통창구] 답변이 올라갔어요\n' + done.join(', ') + '\n앱 → 말하기 → 보낸 글 확인에서 보세요.' + (url ? '\n' + url : '') });

  var meets = rows_(TAB.MEET, 10).filter(function (r) { return str_(r[0]) && str_(r[2]); });
  meets.forEach(function (r) {
    var date = day_(r[1]), title = str_(r[2]), poll = str_(r[5]), res = str_(r[6]), major = str_(r[7]), vote = str_(r[8]), link = str_(r[4]).toUpperCase();
    var dl = (url && link) ? '\n자세히: ' + url + '?i=' + link : (url ? '\n' + url : '');
    if (date >= today && !res) out.push({ key: 'poll', title: '의견 투표 안내 · ' + title,
      text: '[' + distName_() + '] 대의원대회(' + date.slice(5).replace('-', '/') + ') 안건 의견을 받습니다\n안건: ' + title + '\n' + (poll || '이 방 투표에 참여해 주세요') + '\n과반 의견대로 대회에서 투표하고, 결과는 앱에 공개합니다.' + dl });
    else if (res && !vote) out.push({ key: 'res', title: '투표 결과 안내 · ' + title,
      text: '[' + distName_() + '] 의견 투표 결과\n안건: ' + title + '\n결과: ' + res + (major ? '\n과반 의견: ' + major + ' → 대회에서 ' + major + '에 투표합니다.' : '') + dl });
    else if (vote && date >= addDays_(today, -7)) out.push({ key: 'vote', title: '대회 투표 보고 · ' + title,
      text: '[' + distName_() + '] 대의원대회 투표 보고\n안건: ' + title + '\n대의원 투표: ' + vote + (major ? (vote === major ? ' (선거구 과반 의견대로)' : ' (과반 의견 ' + major + '와 다르게, 이유는 앱에)') : '') + (str_(r[9]) ? '\n결과: ' + str_(r[9]) : '') + dl });
  });

  var r = JSON.parse(data_()).report, m = Number(r.prev.slice(5));
  out.push({ key: 'report', title: m + '월 소통창구 숫자 (매달 초에 올리기)',
    text: '[' + distName_() + ' 소통창구] ' + m + '월 숫자\n받은 이야기 ' + (r.gPrev < 0 ? '3건 미만' : r.gPrev + '건') + '\n답변 완료 ' + r.gOldDone + ' / ' + r.gOld + '건\n이번 달 반영 완료 안건 ' + r.doneMonth + '건' +
      (r.meetAll ? '\n대의원대회 과반 의견대로 투표 ' + r.meetSame + ' / ' + r.meetAll + '번' : '') + (url ? '\n' + url : '') });
  return out;
}
function addDays_(ymd, n) { var d = new Date(ymd + 'T12:00:00+09:00'); d.setDate(d.getDate() + n); return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }

function 카톡문구() {
  var items = kakaoTexts_();
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  var html = '<style>body{font:14px sans-serif;margin:0;padding:8px 4px}h3{font-size:14px;margin:14px 0 6px}textarea{width:100%;height:110px;font:13px sans-serif;box-sizing:border-box}button{margin-top:4px;padding:6px 12px}</style>' +
    items.map(function (it, k) {
      return '<h3>' + esc(it.title) + '</h3><textarea id="t' + k + '">' + esc(it.text) + '</textarea><br><button onclick="var t=document.getElementById(\'t' + k + '\');t.select();document.execCommand(\'copy\');this.textContent=\'복사됨\'">복사</button>' +
        (it.key === 'done' ? ' <button onclick="this.disabled=true;google.script.run.withSuccessHandler(function(){document.getElementById(\'m' + k + '\').textContent=\'다음부터 이 번호들은 빠집니다\'}).공지완료(' + JSON.stringify(it.nums).replace(/"/g, '&quot;') + ')">카톡에 올렸어요</button> <span id="m' + k + '"></span>' : '');
    }).join('') + (items.length === 1 ? '<p style="color:#888">새 답변·투표 안내는 없습니다.</p>' : '');
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(460).setHeight(560), '카톡 공지 문구');
}
function 공지완료(nums) {
  var props = PropertiesService.getScriptProperties();
  var told = JSON.parse(props.getProperty('toldG') || '[]');
  (nums || []).forEach(function (n) { n = str_(n); if (n && told.indexOf(n) < 0) told.push(n); });
  props.setProperty('toldG', JSON.stringify(told));
  return told.length;
}

// ----- 인수인계 -----
// 임기가 끝날 때: 남은 일과 넘겨줄 것을 새 탭 하나에 정리합니다 (고충 내용은 옮기지 않고 번호·분류만).
function 인수인계() {
  var ss = SpreadsheetApp.getActive(), name = '인수인계 ' + today_();
  var old = ss.getSheetByName(name); if (old) ss.deleteSheet(old);
  var s = ss.insertSheet(name), rows = [], d = JSON.parse(data_()), r = d.report;
  var add = function (a, b, c, e) { rows.push([a || '', b || '', c || '', e || '']); };
  add(distName_() + ' 소통창구 인수인계', '작성일 ' + today_());
  add('');
  var j = joined_();
  var gAll = rowsT_(TAB.GRIEV, 11, false).filter(function (x) { return str_(x[0]); });
  add('한눈에', '받은 이야기 전체 ' + gAll.length + '건', '답변 완료 ' + gAll.filter(function (x) { return str_(x[7]) === '답변 완료'; }).length + '건', '공개 안건 ' + d.issues.length + '건');
  add('참여', '참여 ' + j.all + j.of, '최근 30일 ' + j.month + j.of, '');
  add('');
  add('답변 안 한 고충·바라는 점', '번호', '분류', '처리 단계');
  rowsT_(TAB.GRIEV, 11, false).filter(function (x) { return str_(x[0]) && str_(x[7]) !== '답변 완료'; })
    .forEach(function (x) { add('', str_(x[0]), str_(x[2]) + ' · ' + str_(x[3]), str_(x[7]) || '접수'); });
  add('');
  add('진행 중인 안건', '번호 · 제목', '지금 단계', '마지막 기록');
  d.issues.filter(function (i) { return STAGES.indexOf(i.stage) >= 0; }).forEach(function (i) {
    var h = i.history[i.history.length - 1];
    add('', i.id + ' · ' + i.title, i.stage, h ? h.date + ' ' + h.note : '');
  });
  add('');
  add('승인 기다리는 안건 제안', String(rowsT_(TAB.ISSUE, 6, false).filter(function (x) { return str_(x[5]) === '검토 대기'; }).length) + '건');
  add('다가오는 대의원대회', d.meets.filter(function (m) { return m.date >= d.today; }).map(function (m) { return m.date + ' ' + m.title; }).join('\n') || '없음');
  add('확인 기다리는 공지·일정', String(rowsPad_(TAB.NEWS, 6).concat(rowsPad_(TAB.EVENT, 6)).filter(function (x) { return pending_(x[5]); }).length) + '건 (공지 사진에서 읽어 온 것)');
  add('다가오는 일정', d.events.filter(function (e) { return (e.end || e.date) >= d.today; }).map(function (e) { return e.date + ' ' + e.title; }).join('\n') || '없음');
  add('');
  add('넘겨줄 것 (순서대로)', '1. 이 시트 소유권을 새 대의원에게 넘기기 (공유 → 새 대의원 추가 → 소유자로 지정)');
  add('', '2. 새 대의원이 확장 프로그램 → Apps Script → 배포 → 배포 관리 → 연필 → 버전: 새 버전 → 배포 (실행: 나, 액세스: 모든 사용자)');
  add('', '3. 주소가 바뀌었다면 앱 화면(GitHub의 index.html)의 SOTONG_API 한 줄을 새 주소로 바꾸기 (자세한 순서는 인수인계 안내서)');
  add('', '4. 새 대의원이 소통창구 관리 메뉴 → 월요일 아침 알림 켜기 (예전 대의원은 Apps Script 트리거에서 자기 알림 지우기)');
  add('', '5. 조합원들의 접수번호·확인코드는 그대로 쓸 수 있다고 안내');
  add('', '6. 공지 사진 읽기: 예전 대의원은 메뉴 [공지 사진 자동 읽기 켜기/끄기]로 끄고 자기 Gemini 키를 지우기. 새 대의원은 자기 키를 만들어 넣고 자기 계정으로 다시 켜기');
  add('', '7. 예전 대의원은 시트 공유에서 빠지기');
  s.getRange(1, 1, rows.length, 4).setValues(rows).setVerticalAlignment('top').setWrap(true);
  s.getRange(1, 1).setFontSize(14).setFontWeight('bold');
  s.setColumnWidth(1, 200); s.setColumnWidth(2, 380); s.setColumnWidth(3, 200); s.setColumnWidth(4, 260);
  rows.forEach(function (x, k) { if (x[0] && k > 1) s.getRange(k + 1, 1).setFontWeight('bold'); });
  ss.setActiveSheet(s);
}

// ==============================================================
//  시트 보기 좋게 정리하기 (메뉴 → '시트 보기 좋게 정리하기')
// ==============================================================
// 여러 번 눌러도 안전합니다. 글(2행부터)은 지우거나 순서를 바꾸지 않고, 열 위치도 그대로 둡니다.
// 하는 일: 1행 제목과 설명 메모, 열 너비, 줄바꿈, 선택 목록(드롭다운), 상태 색깔, 탭 순서·색깔,
//          기술용 탭 숨기기, 「홈」(관리판)과 「사용법」 탭 새로 그리기. 없는 탭은 빈 탭으로 만듭니다.

// 상태 색깔 (연한 바탕 / 진한 글자) - 앱의 칩 모양과 비슷하게
var CHIP = {
  amber: ['#fff4d6', '#8a5a00'],
  blue: ['#e3edff', '#1f4fb8'],
  purple: ['#efe6ff', '#5b35b0'],
  green: ['#e1f5e8', '#1b7a3d'],
  grey: ['#eef0f3', '#5b6470'],
  red: ['#ffe4e4', '#b42318']
};
var LOOK = {
  head: '#eef3ff',      // 1행 제목 바탕
  band: '#f8f9fb',      // 줄무늬 두 번째 줄
  ink: '#191f28',
  sub: '#6b7684',
  tabHome: '#2b5ef5',   // 홈·사용법 탭 색
  tabWork: '#20a464',   // 일하는 탭 색
  tabPublic: '#f5a623', // 앱에 그대로 보이는 탭 색 (일정·소식)
  tabSet: '#8b95a1',    // 설정·숨김 탭 색
  autoMark: '소통창구 자동 탭 (메뉴로 다시 만들어집니다)'
};

// 탭별 열 설명. [1행 제목, 제목에 붙는 설명 메모, 너비(px), 옵션]
// 옵션: wrap(줄바꿈) / clip(한 줄로 자르기) / list(선택 목록) / strict(목록 밖 값 막기) / chips(값별 색) / keep(이미 제목이 있으면 그대로)
// ※ 서버는 1행 글자를 읽지 않습니다. 순서(열 위치)는 위의 서버 코드와 꼭 같아야 합니다.
function columns_() {
  var C = {};
  C[TAB.GRIEV] = [
    ['번호', '자동으로 붙는 번호예요 (G1, G2 …). 고치지 마세요.', 70],
    ['받은 주', '글을 받은 주의 월요일이에요. 보낸 사람을 짐작하지 못하게 날짜 대신 주 단위로만 남겨요.', 110],
    ['종류', '고충 / 대의원에게 (바라는 점). 앱에서 고른 값이에요.', 100, { list: KINDS }],
    ['분류', '안전, 근무환경 … 중 하나. 대의원에게 바라는 점은 - 로 들어와요.', 110, { list: CATS.concat(['-']) }],
    ['요약', '보낸 사람이 쓴 한 줄 요약이에요.', 220, { wrap: true }],
    ['내용', '보낸 사람이 쓴 내용이에요. 셀을 누르면 위쪽 입력줄에서 전체가 보여요. 이 내용은 밖으로 옮기지 마세요.', 300, { clip: true }],
    ['확인코드', '보낸 사람만 아는 코드예요. 절대 고치거나 다른 사람에게 알려 주지 마세요.', 100],
    ['처리 단계', '여기를 바꾸면 보낸 사람 앱에 단계가 보여요. 접수 → 확인 → 처리 중 → 답변 완료', 110,
      { list: G_STAGES, chips: { '접수': 'amber', '확인': 'blue', '처리 중': 'purple', '답변 완료': 'green' } }],
    ['답변', '보낸 사람만 보는 답변이에요. 적은 뒤 처리 단계를 답변 완료로 바꿔 주세요.', 300, { wrap: true }],
    ['연결 안건', '이 고충을 공개 안건으로 정리했다면 그 안건 번호(예: A3)를 적어요. 보낸 사람 앱에 안건이 연결돼 보여요.', 100],
    ['대의원 메모', '앱에 보이지 않는 칸이에요. 대의원 메모로 써도 돼요.', 180, { wrap: true, keep: true }]
  ];
  C[TAB.ISSUE] = [
    ['번호', '자동으로 붙는 번호예요 (A1, A2 …). 직접 안건을 올릴 때는 겹치지 않게 다음 번호를 적어요.', 70],
    ['올린 날', '안건이 들어온 날이에요.', 100],
    ['분류', '안전, 근무환경 … 중 하나', 110, { list: CATS }],
    ['제목', '앱에 보이는 안건 제목이에요.', 240, { wrap: true }],
    ['내용', '앱에 보이는 안건 설명이에요. 셀을 누르면 전체가 보여요.', 300, { clip: true }],
    ['공개 여부', '검토 대기: 아직 안 보임 / 공개: 앱에 모두에게 보임 / 비공개: 숨김. 조합원 제안은 검토 대기로 들어와요.', 110,
      { list: ISSUE_STATES, chips: { '검토 대기': 'amber', '공개': 'green', '비공개': 'grey' } }],
    ['공감 수', '앱에서 누른 공감 수예요. 자동으로 바뀌니 고치지 마세요.', 80],
    ['출처', '조합원 제안 / 대의원 (직접 올림) / 고충에서 (받은 고충을 정리해 공개)', 110, { list: ISSUE_SRCS }]
  ];
  C[TAB.HIST] = [
    ['안건 번호', '진행을 적을 안건 번호 (예: A3)', 90],
    ['날짜', '이 일이 있었던 날', 100],
    ['단계', '앱의 안건 진행 표시가 이 값으로 바뀌어요. 목록에 있는 값만 쓸 수 있어요.', 120,
      { list: ALL_STAGES, strict: true, chips: { '접수': 'blue', '검토': 'blue', '회사 전달': 'purple', '협의': 'purple', '반영 완료': 'green', '미반영 종결': 'grey', '보류': 'amber' } }],
    ['내용 (모두에게 공개)', '앱에서 모두가 보는 한두 줄 설명이에요. 개인이 드러나는 내용은 적지 마세요.', 360, { wrap: true }]
  ];
  C[TAB.COMMENT] = [
    ['번호', '자동으로 붙는 번호예요 (C1, C2 …)', 70],
    ['안건 번호', '어느 안건의 댓글인지', 90],
    ['날짜', '댓글을 단 날', 100],
    ['댓글', '익명 댓글 내용', 320, { wrap: true }],
    ['보이기', '예: 앱에 보임 / 숨김: 앱에서 내림', 90, { list: ['예', '숨김'], chips: { '숨김': 'grey', '예': 'green' } }],
    ['신고 수', '신고가 ' + HIDE_REPORTS + '건 쌓이면 앱에서 저절로 숨겨져요. 0보다 크면 빨갛게 보여요.', 80, { reportsRed: true }],
    ['원댓글 번호', '답글이면 원래 댓글 번호가 들어가요. 고치지 마세요.', 100]
  ];
  C[TAB.MEET] = [
    ['번호', '대회 기록 번호 (예: M1). 비어 있으면 앱에 안 보여요.', 70],
    ['대회 날짜', '대의원대회 날짜', 100],
    ['안건 이름', '대회에서 다루는 안건 이름. 비어 있으면 앱에 안 보여요.', 220, { wrap: true }],
    ['설명', '안건 설명 (앱에 공개)', 260, { wrap: true }],
    ['연결 안건 번호', '앱의 안건(예: A3)과 연결하면 그 안건 화면에 대회 기록이 붙어요.', 110],
    ['투표 안내 문구', '카톡 의견 투표 안내에 넣을 문구', 220, { wrap: true }],
    ['의견 투표 결과', '카톡 투표 결과 (예: 찬성 12, 반대 5)', 160, { wrap: true }],
    ['과반 의견', '선거구 과반 의견 (예: 찬성)', 100, { list: ['찬성', '반대', '기권'] }],
    ['대의원 투표', '대회에서 대의원이 실제로 한 투표', 100, { list: ['찬성', '반대', '기권'] }],
    ['대회 결과', '대회 결과 (예: 가결, 부결)', 160, { wrap: true }]
  ];
  C[TAB.EVENT] = [
    ['일정 이름', '앱 달력에 보이는 이름', 200, { wrap: true }],
    ['종류', '자유롭게 적어요 (예: 공동연차, 행사, 회의). 비우면 기타', 120],
    ['시작일', '날짜를 적어요 (예: 2026-03-05). 비어 있으면 앱에 안 보여요.', 100],
    ['끝나는 날', '하루짜리면 비워 둬요.', 100],
    ['메모', '앱에 함께 보이는 한 줄', 240, { wrap: true }],
    ['공개 여부', '비워 두거나 공개: 앱에 보여요 / 확인 대기: 공지 사진에서 읽어 온 줄이라 아직 앱에 안 보여요. 내용을 확인하고 공개로 바꿔요.', 100,
      { list: SHOW_STATES, chips: { '확인 대기': 'amber', '공개': 'green' } }],
    ['원본', '공지 사진에서 읽어 온 줄이면 원본 파일 링크가 들어가요. 앱에는 안 보여요.', 110]
  ];
  C[TAB.NEWS] = [
    ['날짜', '소식 날짜', 100],
    ['종류', '자유롭게 적어요 (예: 공지, 회의 결과). 비우면 공지', 110],
    ['제목', '앱에 보이는 제목. 비어 있으면 앱에 안 보여요.', 240, { wrap: true }],
    ['내용', '앱에 보이는 내용', 320, { wrap: true }],
    ['맨 위 고정', '예 라고 적으면 앱 맨 위에 고정돼요.', 90, { list: ['예'] }],
    ['공개 여부', '비워 두거나 공개: 앱에 보여요 / 확인 대기: 공지 사진에서 읽어 온 줄이라 아직 앱에 안 보여요. 내용을 확인하고 공개로 바꿔요.', 100,
      { list: SHOW_STATES, chips: { '확인 대기': 'amber', '공개': 'green' } }],
    ['원본', '공지 사진에서 읽어 온 줄이면 원본 파일 링크가 들어가요. 앱에는 안 보여요.', 110]
  ];
  C[TAB.SEATS] = [
    ['자리 지문', '휴대폰마다 다른 무작위 번호의 지문이에요. 사람과 연결되지 않아요. 고치지 마세요.', 220],
    ['처음 연 날', '', 100],
    ['마지막 연 날', '', 100]
  ];
  C[TAB.BACKUP] = [
    [BACKUP_HEAD[0], '복구 코드에서 만든 지문이에요. 고치지 마세요.', 220],
    [BACKUP_HEAD[1], '휴대폰에서 잠근 기록이에요. 서버도 풀 수 없어요. 고치지 마세요.', 300, { clip: true }],
    [BACKUP_HEAD[2], '마지막으로 맡긴 날 (' + LIMIT.backupKeepDays + '일이 지나면 저절로 지워져요)', 100]
  ];
  return C;
}

var WORK_TABS = ['GRIEV', 'ISSUE', 'HIST', 'COMMENT', 'MEET', 'EVENT', 'NEWS'];   // 사람이 일하는 탭 (이 순서로)
var HIDDEN_TABS = ['SEATS', 'BACKUP'];                                            // 기술용 탭 (맨 뒤, 숨김)
var LAZY_HIDDEN_TABS = ['IMPORT_LOG', 'MEAL', 'PROD'];                                            // 필요할 때 생기는 숨김 탭 (정리하기로 만들지는 않음)

function setupSheet() {
  var ss = SpreadsheetApp.getActive(), cols = columns_();
  var made = [];
  // 1) 일하는 탭·기술 탭: 없으면 만들고, 모양을 정리합니다
  WORK_TABS.concat(HIDDEN_TABS).forEach(function (k) {
    var name = TAB[k], s = ss.getSheetByName(name);
    if (!s) { s = ss.insertSheet(name); made.push(name); }
    styleTab_(s, cols[name], k);
  });
  // 2) 설정 탭
  var set = ss.getSheetByName(TAB.SETTINGS);
  if (!set) { set = ss.insertSheet(TAB.SETTINGS); made.push(TAB.SETTINGS); }
  styleSettings_(set);
  // 3) 홈 · 사용법 (항상 새로 그림)
  var home = autoTab_(ss, TAB.HOME), help = autoTab_(ss, TAB.HELP);
  drawHome_(ss, home);
  drawHelp_(help);
  // 4) 탭 순서와 색깔, 숨김
  orderTabs_(ss);
  ss.setActiveSheet(home);
  // 5) 드라이브에 「공지 넣기」 폴더 (있으면 그대로 씀)
  var folderNote = '';
  try { noticeFolders_(); } catch (e) { folderNote = ' 공지 넣기 폴더는 만들지 못했어요 (드라이브 권한을 허용한 뒤 다시 눌러 주세요).'; }
  try {
    ss.toast((made.length ? '정리했어요. 새로 만든 탭: ' + made.join(', ') : '정리했어요. 글은 그대로예요.') + folderNote, '소통창구', 5);
  } catch (e) {}
}

// 자동 탭(홈·사용법): 같은 이름의 탭이 이미 있고 우리가 만든 게 아니면, 지우지 않고 이름만 바꿔 둡니다.
function autoTab_(ss, name) {
  var s = ss.getSheetByName(name);
  if (s && s.getRange(1, 1).getNote() !== LOOK.autoMark && s.getLastRow() > 0) {
    s.setName(name + ' (원래 탭 ' + today_() + ')');
    s = null;
  }
  if (!s) s = ss.insertSheet(name);
  s.clear();                                   // 내용·서식 지우기 (이 탭은 자동으로 다시 그리는 탭)
  s.clearConditionalFormatRules();
  s.getRange(1, 1, s.getMaxRows(), s.getMaxColumns()).clearDataValidations().breakApart();
  s.getRange(1, 1).setNote(LOOK.autoMark);
  return s;
}

function a1Tab_(name) { return "'" + name.replace(/'/g, "''") + "'!"; }

// 일하는 탭 한 개의 모양 정리
function styleTab_(s, spec, key) {
  var n = spec.length, maxR = s.getMaxRows();
  if (s.getMaxColumns() < n) s.insertColumnsAfter(s.getMaxColumns(), n - s.getMaxColumns());
  if (maxR < 2) { s.insertRowsAfter(maxR, 2 - maxR); maxR = 2; }
  var body = maxR - 1;

  // 1행 제목과 설명 메모 (keep 표시가 있는 열은 이미 적힌 제목을 존중)
  var head = s.getRange(1, 1, 1, n), now = head.getValues()[0];
  head.setValues([spec.map(function (c, i) { return c[3] && c[3].keep && str_(now[i]) ? now[i] : c[0]; })]);
  head.setNotes([spec.map(function (c) { return c[1] || ''; })]);
  head.setFontWeight('bold').setFontColor(LOOK.ink).setVerticalAlignment('middle').setWrap(true);
  s.setRowHeight(1, 40);
  s.setFrozenRows(1);
  if (key === 'GRIEV' || key === 'ISSUE') s.setFrozenColumns(1);

  // 글씨 크기·정렬 (내용은 그대로)
  s.getRange(1, 1, maxR, n).setFontSize(11).setVerticalAlignment('top');
  head.setVerticalAlignment('middle');

  // 열 너비, 줄바꿈
  spec.forEach(function (c, i) {
    var o = c[3] || {}, col = s.getRange(2, i + 1, body, 1);
    s.setColumnWidth(i + 1, c[2]);
    if (o.wrap) col.setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
    else if (o.clip) col.setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
  });

  // 선택 목록 (드롭다운). strict가 아니면 목록 밖 값도 받되 작은 경고 표시만 합니다.
  spec.forEach(function (c, i) {
    var o = c[3] || {};
    if (!o.list) return;
    var rule = SpreadsheetApp.newDataValidation().requireValueInList(o.list, true)
      .setAllowInvalid(!o.strict).setHelpText(c[1] || '').build();
    s.getRange(2, i + 1, body, 1).setDataValidation(rule);
  });

  // 줄무늬 + 눈금선 숨기기 (예전에 걸린 줄무늬는 지우고 다시)
  s.getBandings().forEach(function (b) { b.remove(); });
  var band = s.getRange(1, 1, maxR, n).applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false);
  band.setHeaderRowColor(LOOK.head).setFirstRowColor('#ffffff').setSecondRowColor(LOOK.band);
  s.setHiddenGridlines(true);

  // 상태 색깔 (이 메뉴가 만든 규칙만 지우고 다시 만듭니다. 직접 만든 규칙은 그대로)
  var managed = [], add = [];
  spec.forEach(function (c, i) {
    var o = c[3] || {}, col = i + 1, rng = s.getRange(2, col, body, 1);
    if (o.chips) {
      managed.push(col);
      Object.keys(o.chips).forEach(function (v) {
        var p = CHIP[o.chips[v]];
        add.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(v).setBackground(p[0]).setFontColor(p[1]).setRanges([rng]).build());
      });
    }
    if (o.reportsRed) {
      managed.push(col);
      add.push(SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThan(0).setBackground(CHIP.red[0]).setFontColor(CHIP.red[1]).setRanges([rng]).build());
    }
  });
  var keep = s.getConditionalFormatRules().filter(function (r) { return !ourRule_(r, managed); });
  s.setConditionalFormatRules(keep.concat(add));
}

// 이 메뉴가 만든 색깔 규칙인지 (관리하는 열 하나에만 걸려 있고, 바탕색이 우리 색일 때)
function ourRule_(rule, managed) {
  var rs = rule.getRanges();
  if (!rs.length || !rs.every(function (r) { return r.getNumColumns() === 1 && r.getRow() === 2 && managed.indexOf(r.getColumn()) >= 0; })) return false;
  var bg = '';
  try { var b = rule.getBooleanCondition(); if (b) bg = String(b.getBackground() || ''); } catch (e) {}
  if (!bg) { try { bg = rule.getBooleanCondition().getBackgroundObject().asRgbColor().asHexString(); } catch (e) {} }
  bg = bg.toLowerCase();
  return Object.keys(CHIP).some(function (k) { return CHIP[k][0] === bg; });
}

// 설정 탭: 값(B열)은 건드리지 않고, 비어 있는 이름표(A열)와 설명 메모만 채웁니다.
function styleSettings_(s) {
  var rows = [
    [CELL.GATE, '입장 코드', '앱에 들어올 때 넣는 코드예요. 바꾸면 모두 새 코드를 넣어야 해요. 비워 두면 누구나 들어올 수 있으니 꼭 채워 두세요.'],
    [CELL.CAP, '선거구 인원수', '앱을 쓸 수 있는 휴대폰 수예요. 사람이 늘거나 줄면 바꿔 주세요. 비워 두면 제한이 없어요.'],
    [CELL.NEXT_URL, '새 앱 주소 (예전 링크 안내)', '예전 링크로 들어온 사람을 이 주소로 안내해요. https:// 로 시작하는 앱 주소를 적어요. 비워 두면 예전 링크에서 예전 화면이 열려요.'],
    [CELL.TEST, '대표 테스트 코드', '대표만 아는 테스트용 코드예요. 앱 입장 화면에 넣으면 실제 앱을 써 볼 수 있어요. 자리를 쓰지 않고, 쓴 글은 [테스트] 표시가 붙어 다른 사람에게 안 보여요. 다 써 본 뒤 메뉴 → 테스트 기록 모두 지우기.'],
    [CELL.ADMIN, '대의원 코드', '앱 대의원 모드 코드. 시트를 남과 공유하지 마세요. 보기용 칸이에요: 지우거나 다른 글자를 넣으면 새 무작위 코드로 바뀌고, 들어와 있던 대의원 모드는 모두 나가져요.'],
    [CELL.DIST, '선거구 이름', '앱 제목·안내 문구·카톡 문구·알림 메일에 쓰는 이름이에요. 비워 두면 8선거구. 다른 선거구가 복사해 쓸 때 [처음 설정] 메뉴로 적어요.'],
    [CELL.GEMINI_KEY, 'Gemini API 키 (공지 사진 읽기)', '공지 사진을 읽을 때 쓰는 키예요. aistudio.google.com → Get API key 에서 무료로 만들어 여기에 붙여 넣어요. 시트를 공유받은 사람은 이 칸을 볼 수 있어요. 더 안전한 방법(스크립트 속성)은 사용법 탭에 있어요.']
  ];
  rows.forEach(function (r) {
    var b = s.getRange(r[0]), row = b.getRow(), a = s.getRange(row, 1);
    if (!str_(a.getValue())) a.setValue(r[1]);
    a.setFontWeight('bold').setNote(r[2]);
    b.setNote(r[2]).setBackground('#fffbe6').setFontSize(12);
  });
  s.setColumnWidth(1, 200);
  s.setColumnWidth(2, 320);
  s.getRange(1, 1, Math.max(s.getMaxRows(), 1), Math.min(s.getMaxColumns(), 6)).setFontSize(11).setVerticalAlignment('middle');
  s.setHiddenGridlines(true);
}

// 탭 순서: 홈 → 사용법 → 일하는 탭 → 설정 → (그 밖의 탭) → 숨긴 기술 탭
function orderTabs_(ss) {
  var want = [TAB.HOME, TAB.HELP].concat(WORK_TABS.map(function (k) { return TAB[k]; }), [TAB.SETTINGS]);
  var hidden = LAZY_HIDDEN_TABS.concat(HIDDEN_TABS).map(function (k) { return TAB[k]; });
  var others = ss.getSheets().map(function (s) { return s.getName(); })
    .filter(function (n) { return want.indexOf(n) < 0 && hidden.indexOf(n) < 0; });
  var order = want.concat(others, hidden), pos = 1, wasHidden = [];
  order.forEach(function (name) {
    var s = ss.getSheetByName(name);
    if (!s) return;
    if (s.isSheetHidden()) { wasHidden.push(name); s.showSheet(); }   // 옮기려면 잠깐 보여야 함
    ss.setActiveSheet(s);
    ss.moveActiveSheet(pos++);
  });
  var color = {};
  color[TAB.HOME] = LOOK.tabHome; color[TAB.HELP] = LOOK.tabHome;
  ['GRIEV', 'ISSUE', 'HIST', 'COMMENT', 'MEET'].forEach(function (k) { color[TAB[k]] = LOOK.tabWork; });
  color[TAB.EVENT] = LOOK.tabPublic; color[TAB.NEWS] = LOOK.tabPublic;
  color[TAB.SETTINGS] = LOOK.tabSet;
  hidden.forEach(function (n) { color[n] = LOOK.tabSet; });
  Object.keys(color).forEach(function (n) { var s = ss.getSheetByName(n); if (s) s.setTabColor(color[n]); });
  ss.setActiveSheet(ss.getSheetByName(TAB.HOME));
  // 기술용 탭은 숨기고, 원래 숨겨 두었던 다른 탭도 다시 숨깁니다 (홈·사용법은 항상 보이게)
  hidden.concat(wasHidden).forEach(function (n) {
    var s = ss.getSheetByName(n);
    if (s && n !== TAB.HOME && n !== TAB.HELP && !s.isSheetHidden()) s.hideSheet();
  });
}

// 칸 여러 개를 합치고 글이나 수식을 넣습니다 (첫 칸에 먼저 넣고 합쳐야 다른 칸에 같은 값이 숨어 들어가지 않음)
function put_(range, v) {
  var first = range.getCell(1, 1);
  if (String(v).charAt(0) === '=') first.setFormula(v); else first.setValue(v);
  return range.merge();
}

// ----- 홈 (관리판) -----
function drawHome_(ss, s) {
  var G = a1Tab_(TAB.GRIEV), I = a1Tab_(TAB.ISSUE), C = a1Tab_(TAB.COMMENT), P = a1Tab_(TAB.SEATS),
      E = a1Tab_(TAB.EVENT), M = a1Tab_(TAB.MEET), N = a1Tab_(TAB.NEWS);
  var gid = function (name) { var t = ss.getSheetByName(name); return t ? t.getSheetId() : 0; };
  var link = function (name, label) { return '=HYPERLINK("#gid=' + gid(name) + '","' + label + '")'; };

  if (s.getMaxColumns() < 11) s.insertColumnsAfter(s.getMaxColumns(), 11 - s.getMaxColumns());
  if (s.getMaxRows() < 24) s.insertRowsAfter(s.getMaxRows(), 24 - s.getMaxRows());
  [24, 210, 16, 210, 16, 210, 16, 210, 16, 210, 24].forEach(function (w, i) { s.setColumnWidth(i + 1, w); });
  s.setHiddenGridlines(true);
  s.getRange(1, 1, s.getMaxRows(), 11).setFontSize(11).setFontColor(LOOK.ink).setVerticalAlignment('middle').setWrap(true);

  s.getRange('B1').setValue('소통창구 관리판').setFontSize(20).setFontWeight('bold');
  put_(s.getRange('B2:J2'), '숫자는 시트 내용에 따라 저절로 바뀌어요. 이 탭에는 아무것도 적지 않아도 돼요.').setFontColor(LOOK.sub);
  s.setRowHeight(1, 52); s.setRowHeight(3, 12);

  // 상태 카드 5개: [이름, 숫자 수식, 도움말, 바로가기 탭, 바탕색, 숫자색]
  var cards = [
    ['답변 기다리는 고충', '=IFERROR(COUNTIFS(' + G + 'A2:A,"<>",' + G + 'H2:H,"<>답변 완료"),0)',
      '처리 단계(H열)를 바꾸고 답변(I열)을 적어요', TAB.GRIEV, '#fff8e6', '#8a5a00'],
    ['검토 기다리는 안건 제안', '=IFERROR(COUNTIF(' + I + 'F2:F,"검토 대기"),0)',
      '괜찮으면 공개 여부(F열)를 공개로 바꿔요', TAB.ISSUE, '#eef4ff', '#1f4fb8'],
    ['신고된 댓글', '=IFERROR(COUNTIFS(' + C + 'F2:F,">0",' + C + 'E2:E,"<>숨김"),0)',
      '내릴 댓글은 보이기(E열)를 숨김으로 바꿔요', TAB.COMMENT, '#fff0f0', '#b42318'],
    ['최근 7일 앱을 연 휴대폰', '=IFERROR(COUNTIFS(' + P + 'A2:A,"<>",' + P + 'C2:C,">="&(TODAY()-6)),0)',
      '선거구 인원수(설정 B2) 중 몇 대가 쓰는지', TAB.SETTINGS, '#eefaf2', '#1b7a3d'],
    ['확인 기다리는 공지·일정', '=IFERROR(COUNTIF(' + N + 'F2:F,"' + PENDING + '"),0)+IFERROR(COUNTIF(' + E + 'F2:F,"' + PENDING + '"),0)',
      '공지 사진에서 읽어 온 줄이에요. 확인하고 소식·일정 탭 F열을 공개로', TAB.NEWS, '#f5f0ff', '#5b35b0']
  ];
  cards.forEach(function (c, k) {
    var col = 2 + k * 2;
    s.getRange(4, col).setValue(c[0]).setFontWeight('bold').setFontColor(LOOK.sub);
    s.getRange(5, col).setFormula(c[1]).setFontSize(30).setFontWeight('bold').setFontColor(c[5]).setHorizontalAlignment('left');
    s.getRange(6, col).setValue(c[2]).setFontSize(10).setFontColor(LOOK.sub);
    s.getRange(7, col).setFormula(link(c[3], c[3] + ' 탭 열기 →')).setFontColor('#2b5ef5');
    s.getRange(4, col, 4, 1).setBackground(c[4]);
  });
  s.setRowHeight(4, 30); s.setRowHeight(5, 54); s.setRowHeight(6, 34); s.setRowHeight(7, 28);

  // 다가오는 일정 / 대의원대회 (앞으로 3개). 일정은 '확인 대기' 줄을 빼고 셉니다.
  var upcoming = function (T, dateCol, titleCol, endCol, k, hideCol) {
    var cond = endCol ? '((' + T + dateCol + '2:' + dateCol + '>=TODAY())+(' + T + endCol + '2:' + endCol + '>=TODAY())>0)' : '(' + T + dateCol + '2:' + dateCol + '>=TODAY())';
    if (hideCol) cond += ',' + T + hideCol + '2:' + hideCol + '<>"' + PENDING + '"';
    var list = 'SORT(FILTER({' + T + dateCol + '2:' + dateCol + ',' + T + titleCol + '2:' + titleCol + '},' + T + titleCol + '2:' + titleCol + '<>"",' + cond + '),1,TRUE)';
    return '=IFERROR(MONTH(INDEX(' + list + ',' + k + ',1))&"월 "&DAY(INDEX(' + list + ',' + k + ',1))&"일  ·  "&INDEX(' + list + ',' + k + ',2),' + (k === 1 ? '"다가오는 것이 없어요"' : '""') + ')';
  };
  put_(s.getRange('B9:D9'), '다가오는 일정').setFontSize(13).setFontWeight('bold');
  put_(s.getRange('F9:H9'), '다가오는 대의원대회').setFontSize(13).setFontWeight('bold');
  for (var k = 1; k <= 3; k++) {
    put_(s.getRange(9 + k, 2, 1, 3), upcoming(E, 'C', 'A', 'D', k, 'F'));
    put_(s.getRange(9 + k, 6, 1, 3), upcoming(M, 'B', 'C', '', k));
  }
  s.getRange('B10:D12').setBackground('#f8f9fb');
  s.getRange('F10:H12').setBackground('#f8f9fb');
  s.getRange('B13').setFormula(link(TAB.EVENT, '일정 탭 열기 →')).setFontColor('#2b5ef5');
  s.getRange('F13').setFormula(link(TAB.MEET, '대의원대회 탭 열기 →')).setFontColor('#2b5ef5');

  // 이렇게 쓰면 돼요 (6줄)
  put_(s.getRange('B15:J15'), '이렇게 쓰면 돼요').setFontSize(13).setFontWeight('bold');
  var how = [
    '1. 위 카드 숫자가 0이 아니면, 카드 아래 링크를 눌러 해당 탭으로 가요.',
    '2. 고충: 답변(I열)을 적고 처리 단계(H열)를 답변 완료로 바꾸면 보낸 사람 앱에 보여요. 고충 내용은 밖으로 옮기지 않아요.',
    '3. 안건: 조합원 제안이 괜찮으면 공개 여부(F열)를 공개로. 진행될 때마다 처리기록 탭에 한 줄씩 (안건 번호 · 날짜 · 단계 · 내용).',
    '4. 댓글: 신고 수가 빨간 댓글을 보고, 내릴 것은 보이기(E열)를 숨김으로. 신고가 ' + HIDE_REPORTS + '건 쌓이면 저절로 숨겨져요.',
    '5. 공지 사진: 드라이브 「공지 넣기」 폴더에 넣으면 소식·일정 탭에 확인 대기로 들어와요. 확인하고 F열을 공개로 바꾸면 앱에 보여요.',
    '6. 카톡 공지는 위쪽 메뉴 [소통창구 관리] → [카톡 공지 문구 만들기]. 더 자세한 설명은 사용법 탭에 있어요.'
  ];
  how.forEach(function (t, i) { put_(s.getRange(16 + i, 2, 1, 9), t); s.setRowHeight(16 + i, 30); });
  put_(s.getRange('B22:J22'), '시트가 어수선해지면 메뉴 [소통창구 관리] → [시트 보기 좋게 정리하기]를 다시 눌러도 돼요. 글은 지워지지 않아요.')
    .setFontSize(10).setFontColor(LOOK.sub);
  s.getRange('B23').setFormula(link(TAB.HELP, '사용법 탭 열기 →')).setFontColor('#2b5ef5');
  s.setFrozenRows(0);
}

// ----- 사용법 -----
function drawHelp_(s) {
  var R = [];   // [종류, 왼쪽, 오른쪽]  종류: t 제목 / h 소제목 / r 줄 / p 문단
  var t = function (a) { R.push(['t', a, '']); }, h = function (a) { R.push(['h', a, '']); },
      r = function (a, b) { R.push(['r', a, b]); }, p = function (a) { R.push(['p', a, '']); };

  t('소통창구 사용법');
  p('이 시트는 소통창구 앱의 장부예요. 조합원이 앱에서 보낸 글이 여기에 쌓이고, 여기서 고친 내용이 앱에 보여요. 아래 순서대로 읽으면 돼요.');

  h('탭 안내');
  r('홈', '관리판이에요. 지금 처리할 것의 숫자와 다가오는 일정이 보여요. 자동으로 그려지는 탭이라 적지 않아도 돼요.');
  r('사용법', '지금 보고 있는 설명서예요. 메뉴로 다시 만들어져요.');
  r(TAB.GRIEV, '블라인드 라인. 고충과 대의원에게 바라는 점이 쌓여요. 대의원만 보는 탭이에요. 앱에는 건수만 보이고, 보낸 사람만 번호와 확인코드로 단계·답변을 봐요.');
  r(TAB.ISSUE, '공개 라인. 조합원이 제안한 안건은 검토 대기로 들어와요. 공개로 바꾸면 앱에 모두에게 보여요.');
  r(TAB.HIST, '공개된 안건이 어디까지 진행됐는지 한 줄씩 적는 곳이에요. 마지막 줄의 단계가 앱에 표시돼요.');
  r(TAB.COMMENT, '안건에 달린 익명 댓글이에요. 신고가 들어오면 신고 수가 올라가요.');
  r(TAB.MEET, '대의원대회 기록이에요. 카톡 의견 투표 결과와 대의원의 실제 투표를 적으면 앱에 공개돼요.');
  r(TAB.EVENT, '앱 달력에 보이는 일정이에요. F열이 확인 대기인 줄은 앱에 안 보여요.');
  r(TAB.NEWS, '앱의 소식(공지)이에요. F열이 확인 대기인 줄은 앱에 안 보여요.');
  r(TAB.SETTINGS, '입장 코드, 선거구 인원수, 새 앱 주소. 사람이 직접 바꾸는 값은 여기에만 있어요.');
  r('숨긴 탭', TAB.SEATS + ' (휴대폰 자리), ' + TAB.BACKUP + ' (휴대폰을 바꿀 때 되찾을 잠긴 기록). 서버가 쓰는 탭이라 열어 볼 필요가 없어요. 고치거나 지우지 마세요.');
  r(TAB.IMPORT_LOG + ' (숨김)', '공지 사진 읽기 결과가 한 줄씩 남는 곳이에요. 메뉴 [공지 읽기 기록 보기]로 열어요. 지워도 괜찮아요.');
  r('인수인계 날짜', '메뉴의 인수인계 정리로 만든 탭이에요. 지워도 괜찮아요.');

  h('직접 고치는 칸');
  r(TAB.GRIEV + ' H열 처리 단계', '접수 → 확인 → 처리 중 → 답변 완료. 바꾸는 즉시 보낸 사람 앱에 보여요.');
  r(TAB.GRIEV + ' I열 답변', '보낸 사람만 보는 답변. 다 적은 뒤 H열을 답변 완료로 바꿔요.');
  r(TAB.GRIEV + ' J열 연결 안건', '이 고충을 공개 안건으로 정리했다면 안건 번호(예: A3). 보낸 사람 앱에 그 안건이 연결돼요.');
  r(TAB.GRIEV + ' K열 메모', '앱에 보이지 않는 대의원 메모 칸.');
  r(TAB.ISSUE + ' F열 공개 여부', '검토 대기 / 공개 / 비공개. 공개만 앱에 보여요.');
  r(TAB.ISSUE + ' H열 출처', '조합원 제안 / 대의원 / 고충에서. 앱에 누가 올린 안건인지 표시돼요.');
  r(TAB.ISSUE + ' 새 줄 직접 추가', '대의원이 직접 안건을 올릴 때: 번호(다음 A번호), 날짜, 분류, 제목, 내용, 공개 여부=공개, 공감 수=0, 출처=대의원.');
  r(TAB.HIST + ' 새 줄', '안건 번호, 날짜, 단계(목록에서 고르기: ' + ALL_STAGES.join(', ') + '), 모두에게 공개되는 한두 줄 내용.');
  r(TAB.COMMENT + ' E열 보이기', '예 = 보임, 숨김 = 앱에서 내림. 신고 수가 ' + HIDE_REPORTS + '건 이상이면 저절로 숨겨져요.');
  r(TAB.MEET, 'A 번호와 C 안건 이름이 있어야 앱에 보여요. E열에 안건 번호를 적으면 그 안건 화면에 붙어요. H 과반 의견과 I 대의원 투표는 같은 말(찬성/반대/기권)로 적어야 비교돼요.');
  r(TAB.EVENT, 'A 이름과 C 시작일이 있어야 앱에 보여요. 하루짜리면 D는 비워요.');
  r(TAB.NEWS, 'C 제목이 있어야 앱에 보여요. E열에 예를 적으면 맨 위에 고정돼요.');
  r(TAB.NEWS + '·' + TAB.EVENT + ' F열 공개 여부', '비워 두거나 공개 = 앱에 보임, ' + PENDING + ' = 아직 안 보임. 공지 사진에서 읽어 온 줄은 ' + PENDING + '로 들어와요. G열 원본은 그 사진 링크예요.');
  r('고치면 안 되는 칸', '번호(A열), 받은 주, 확인코드, 공감 수, 신고 수, 원댓글 번호. 서버가 자동으로 적는 칸이에요.');

  h(TAB.SETTINGS + ' 탭');
  r(CELL.GATE + ' 입장 코드', '앱에 들어올 때 모두가 넣는 같은 코드. 밖으로 샜다면 바꾸고 카톡방에 새 코드를 공지해요. 바꾸면 모두 새 코드를 넣어야 하고, 자리도 새로 잡혀요. 비워 두면 누구나 들어올 수 있어요.');
  r(CELL.CAP + ' 선거구 인원수', '앱을 쓸 수 있는 휴대폰 수. 인원이 바뀌면 고쳐요. 자리가 다 차면 새 휴대폰은 못 들어와요 (메뉴의 자리 비우기로 정리).');
  r(CELL.NEXT_URL + ' 새 앱 주소', '예전 링크(구글 주소)로 들어온 사람을 안내할 새 앱 주소. https:// 로 시작. 비워 두면 예전 링크에서 예전 화면이 열려요.');
  r(CELL.GEMINI_KEY + ' Gemini API 키', '공지 사진 읽기에 쓰는 키. 아래 [공지 사진 읽기] 순서대로 만들어 붙여 넣어요. 이 칸은 시트를 공유받은 사람도 볼 수 있어요.');
  r('다른 칸', CELL.GATE + ', ' + CELL.CAP + ', ' + CELL.NEXT_URL + ', ' + CELL.GEMINI_KEY + ', ' + CELL.DIST + ', ' + CELL.TEST + ', ' + CELL.ADMIN + ' 말고는 서버가 읽지 않아요. 메모로 써도 돼요.');

  h('메뉴 [소통창구 관리]');
  r('시트 보기 좋게 정리하기', '제목, 색깔, 드롭다운, 탭 순서를 다시 정리하고 홈·사용법 탭을 새로 그려요. 여러 번 눌러도 글은 지워지지 않아요.');
  r('사용법 보기 / 홈 보기', '이 탭과 관리판으로 바로 가요.');
  r('카톡 공지 문구 만들기', '답변이 올라간 번호, 대의원대회 투표 안내·결과, 매달 숫자를 카톡에 붙일 문구로 만들어 줘요.');
  r('인수인계 정리 탭 만들기', '임기가 끝날 때 남은 일을 탭 하나로 정리해요 (고충 내용은 옮기지 않아요).');
  r('입장 자리 모두 비우기', '모든 자리를 비워요. 모두 다음에 앱을 열 때 다시 자리를 잡아요. 입장 코드(설정 B1)를 바꿔도 자리가 모두 비워져요. 조합원 휴대폰의 자리 코드와 보낸 글 목록은 그대로라, 새 코드만 넣으면 같은 자리로 다시 들어와요.');
  r('오래 안 쓴 자리 정리', '90일 넘게 앱을 안 연 휴대폰의 자리를 비워요 (대의원 모드에서는 30·60·90일 중 골라서). 폰을 바꾼 사람의 옛 자리가 여기서 정리돼요. 자리가 꽉 차면 서버가 정한 기간(기본 90일, 대의원 모드에서 60·90·180일·끔) 넘게 안 쓴 자리 중 가장 오래된 것을 새로 오는 사람에게 넘겨줘요.');
  r('자리 차단', '문제가 된 댓글(C번호)이나 안건 제안(A번호)을 적으면, 그 글을 쓴 휴대폰 자리가 글·댓글·공감·신고를 못 하게 막아요. 누구인지는 대의원도 알 수 없어요. 고충(G번호)은 블라인드를 지키려고 차단 표식을 남기지 않아요.');
  r('차단 풀기', '차단할 때 적었던 글 번호를 골라 풀어요.');
  r(CELL.TEST + ' 대표 테스트 코드', '앱 입장 화면에 넣으면 테스트 모드(노란 띠)로 들어가요. 자리를 안 쓰고, 쓴 고충·안건·댓글·되찾기 기록에 [테스트] 표시가 붙어 다른 사람·알림 메일·카톡 문구·숫자에 안 나와요. 차단·코드 바꾸기도 테스트 자리로만 시험돼요. 입장 코드(B1)를 바꿔도 그대로예요.');
  r(CELL.ADMIN + ' 대의원 코드', '앱 대의원 모드 코드(20자). 서버 기준은 스크립트 속성이고 이 칸은 보기용이에요. 칸을 지우거나 다른 글자를 넣으면 새 무작위 코드로 바뀌고 들어와 있던 대의원 모드는 모두 나가져요 (폰을 잃어버렸을 때). 손으로 적은 값을 코드로 쓰지는 않아요. 시트를 남과 공유하지 마세요.');
  r('대의원 모드 (앱에서 관리)', '앱 홈 맨 아래 「대의원」이나 입장 화면에 대의원 코드(20자)를 넣으면 들어가요. 고충 답변, 안건 승인·합치기, 댓글 숨기기, 차단, 입장 코드 바꾸기, 소식·일정·대의원대회 기록, 공지 사진 읽기를 앱에서 할 수 있어요. 코드는 메뉴 → 대의원 코드 보기 (시트에는 안 적혀요).');
  r('대의원 코드 새로 만들기', '코드가 샜거나 폰을 잃어버렸을 때 눌러요. 대의원 모드로 들어와 있던 폰이 모두 나가져요.');
  r('테스트 기록 모두 지우기', '[테스트] 표시가 붙은 줄만 지워요 (진짜 글은 그대로). 지우기 전에 몇 줄인지 물어봐요.');
  r('테스트 코드 새로 만들기', '테스트 코드가 샜거나 입장 코드 바뀜 화면을 시험해 볼 때 눌러요. 새 코드를 알려 줘요.');
  r('입장 코드 바꾸고 모두 다시 입장', '최후의 방법. 새 입장 코드를 정하면 모든 자리가 비워지고, 모두 카톡에 새로 공지한 코드로 다시 들어와요. 차단은 그대로 남아요. 차단된 사람이 브라우저 기록을 지워 새 자리로 들어오는 것까지 막고 싶을 때 써요.');
  r('입장 자리 모두 비우기', '모든 자리를 비워요. 모두 다음에 앱을 열 때 다시 자리를 잡아요.');
  r('월요일 아침 알림 켜기', '매주 월요일 아침, 처리할 것의 건수만 메일로 받아요 (내용은 메일에 없어요). 처음 한 번 권한 허용이 필요해요.');
  r('공지 사진 지금 읽기', '「공지 넣기」 폴더의 새 사진·PDF를 지금 바로 읽어요 (한 번에 ' + NOTICE.perRun + '개까지).');
  r('공지 사진 자동 읽기 켜기/끄기', '켜면 ' + NOTICE.everyMinutes + '분마다 저절로 읽어요. 한 번 더 누르면 꺼져요. 켠 사람의 계정으로 움직여요.');
  r('공지 넣기 폴더 열기 / 공지 읽기 기록 보기', '사진을 넣을 폴더 링크를 보여 주고, 읽은 결과와 실패한 이유를 보여 줘요.');

  h('공지 사진 읽기 (Gemini)');
  p('종이 공지를 손으로 옮겨 적지 않아도 돼요. 공지 사진이나 PDF를 드라이브 「' + NOTICE.folder + '」 폴더에 넣으면 Gemini(구글의 AI)가 읽어서 ' + TAB.NEWS + '·' + TAB.EVENT + ' 탭 맨 아래에 ' + PENDING + '로 넣어 줘요. 대의원이 확인하고 공개로 바꾸기 전에는 앱에 보이지 않아요.');
  r('1. 무료 키 만들기', 'aistudio.google.com 에 내 구글 계정으로 들어가요 → Get API key → Create API key → 나온 키(AIza로 시작)를 복사해요. 키는 비밀번호처럼 다른 사람에게 보여 주지 마세요.');
  r('2. 키 붙여 넣기', '둘 중 하나. (가) 쉬운 방법: 「' + TAB.SETTINGS + '」 탭 ' + CELL.GEMINI_KEY + ' 칸에 붙여 넣기. 단, 시트를 공유받은 사람은 키를 볼 수 있어요. (나) 더 안전한 방법: 확장 프로그램 → Apps Script → 왼쪽 톱니바퀴(프로젝트 설정) → 맨 아래 스크립트 속성 → 스크립트 속성 추가 → 속성: GEMINI_API_KEY, 값: 키 → 저장. 둘 다 있으면 (나)를 먼저 써요.');
  r('3. 처음 한 번 권한 허용', '공지 메뉴를 처음 누르면 구글이 권한을 물어요 (드라이브 파일 보기·옮기기, 외부 서비스에 연결). 내 계정을 고르고 허용해요. "확인되지 않은 앱" 화면이 나오면 고급 → 프로젝트 이름으로 이동 → 허용.');
  r('4. 사진 넣기', '메뉴 [공지 넣기 폴더 열기]로 폴더를 열고 사진을 올려요. 이 시트가 있는 드라이브 폴더 안에 있어요. 읽을 수 있는 파일: JPG, PNG, WEBP, HEIC(아이폰 사진), PDF. 다 읽은 파일은 그 안의 「' + NOTICE.doneFolder + '」 폴더로 옮겨져요.');
  r('5. 읽기', '메뉴 [공지 사진 지금 읽기]는 바로 한 번 읽어요. [공지 사진 자동 읽기 켜기/끄기]로 켜 두면 ' + NOTICE.everyMinutes + '분마다 저절로 읽어요.');
  r('6. 확인하고 공개', PENDING + '로 들어온 줄을 G열 원본과 비교해 고칠 곳을 고치고, F열을 공개로 바꾸면 앱에 보여요. 필요 없는 줄은 줄째 지워요. 사진에 연도가 없으면 오늘부터 1년 안의 가장 가까운 날짜로 넣어요. 날짜가 틀리지 않았는지 꼭 봐 주세요.');
  r('안 읽혔을 때', '파일은 「' + NOTICE.folder + '」 폴더에 그대로 남고, 이유가 숨긴 탭 「' + TAB.IMPORT_LOG + '」에 한 줄 남아요. 같은 파일이 ' + NOTICE.maxTries + '번 실패하면 더 읽지 않으니, 사진을 다시 찍어 새로 올리거나 직접 적어요.');
  r('무료 사용 주의', '무료 키로 보낸 사진은 구글이 자기 서비스를 좋게 만드는 데 쓸 수 있어요. 그래서 이름, 전화번호, 사번, 얼굴처럼 개인 정보가 보이는 사진은 올리지 마세요 (가리고 찍거나 직접 적어요). 하루 무료 사용량을 넘으면 그날은 멈췄다가 다음 날 다시 읽어요.');
  r('대의원이 바뀌면', '키와 자동 읽기는 켠 사람의 계정으로 움직여요. 예전 대의원은 자동 읽기를 끄고 aistudio.google.com 에서 자기 키를 지워요. 새 대의원은 자기 키를 만들어 넣고(설정 ' + CELL.GEMINI_KEY + ' 또는 스크립트 속성을 새 키로 바꾸기), 자기 계정으로 자동 읽기를 켜요.');

  h('절대 바꾸면 안 되는 것');
  r('열 순서', '어느 탭이든 열을 끼워 넣거나 지우거나 순서를 바꾸지 마세요. 서버는 열 위치로 읽어요. 메모가 더 필요하면 맨 오른쪽 빈 열을 쓰세요.');
  r('1행', '1행은 제목 줄이에요. 2행부터가 글이에요. 1행 위에 줄을 끼워 넣지 마세요.');
  r('탭 이름', '탭 이름을 바꾸면 앱이 멈춰요.');
  r('숨긴 탭', TAB.SEATS + ', ' + TAB.BACKUP + ' 탭은 지우거나 고치지 마세요.');
  r('확인코드와 고충 내용', '밖으로 복사하거나 다른 사람에게 보여 주지 마세요.');
  r('Apps Script 배포', '배포를 고칠 때는 [배포 관리] → 연필 → 새 버전. [새 배포]를 만들면 앱 주소가 바뀌어요.');

  h('문제가 생겼을 때');
  r('앱에 "입장 코드가 맞지 않아요"', '설정 B1을 확인하고, 카톡방에 공지한 코드와 같은지 봐요.');
  r('앱에 "자리가 다 찼어요"', '설정 B2 인원수를 확인하고, 메뉴 [오래 안 쓴 자리 정리]를 눌러요.');
  r('공지 사진이 안 읽혀요', '메뉴 [공지 읽기 기록 보기]에서 이유를 봐요. 키가 없거나 틀렸다면 키를 다시 붙여 넣고, 사용량을 다 썼다면 다음 날 저절로 다시 읽어요.');
  r('앱에 아무것도 안 보여요', '탭 이름이 바뀌었는지, 열이 끼워졌는지 확인해요. 실행 취소(Ctrl+Z)나 파일 → 버전 기록으로 되돌릴 수 있어요.');
  r('Apps Script를 고친 뒤 앱이 안 돼요', 'Apps Script → [배포] → [배포 관리] → 연필 → 버전에서 예전 버전을 골라 [배포]하면 예전대로 돌아가요.');
  r('시트 모양이 흐트러졌어요', '메뉴 [시트 보기 좋게 정리하기]를 눌러요.');
  r('그래도 안 되면', '인수인계 안내서(HANDOVER)의 되돌리기 순서를 따라 하거나, 예전 대의원에게 물어봐요.');

  var n = R.length;
  if (s.getMaxRows() < n + 2) s.insertRowsAfter(s.getMaxRows(), n + 2 - s.getMaxRows());
  if (s.getMaxColumns() < 4) s.insertColumnsAfter(s.getMaxColumns(), 4 - s.getMaxColumns());
  s.setColumnWidth(1, 24); s.setColumnWidth(2, 230); s.setColumnWidth(3, 640); s.setColumnWidth(4, 24);
  s.setHiddenGridlines(true);
  s.getRange(2, 2, n, 2).setValues(R.map(function (x) { return [x[1], x[2]]; }));
  s.getRange(1, 1, n + 2, 4).setFontSize(11).setFontColor(LOOK.ink).setVerticalAlignment('top').setWrap(true);
  R.forEach(function (x, i) {
    var row = i + 2;
    if (x[0] === 't') { s.getRange(row, 2, 1, 2).merge().setFontSize(20).setFontWeight('bold'); s.setRowHeight(row, 48); }
    else if (x[0] === 'p') { s.getRange(row, 2, 1, 2).merge().setFontColor(LOOK.sub); }
    else if (x[0] === 'h') { s.getRange(row, 2, 1, 2).merge().setFontSize(13).setFontWeight('bold').setBackground(LOOK.head).setVerticalAlignment('middle'); s.setRowHeight(row, 34); }
    else s.getRange(row, 2).setFontWeight('bold');
  });
}

// ==============================================================
//  공지 사진 읽기 (Gemini)
// ==============================================================
// 드라이브 「공지 넣기」 폴더의 사진·PDF를 Gemini에 보내 공지와 일정을 뽑고, 「소식」「일정」 탭에 '확인 대기'로 넣습니다.
// - 다 읽은 파일은 「처리됨」 폴더로 옮깁니다. 실패하면 파일은 그대로 두고 「공지 읽기 기록」 탭에 한 줄 남깁니다.
// - 키는 스크립트 속성 GEMINI_API_KEY → 없으면 「설정」 B8 에서 읽습니다. 키는 어디에도 기록하지 않습니다.
// - 앱 요청과 겹치지 않게 앱이 쓰는 잠금(스크립트 잠금)과 다른 '문서 잠금'을 씁니다.

// ----- 폴더 -----
// 시트와 같은 드라이브 폴더 안에서 이름으로 먼저 찾고, 없으면 만듭니다. 찾은 폴더 번호는 스크립트 속성에 기억합니다.
function noticeFolders_() {
  var props = PropertiesService.getScriptProperties(), ssId = SpreadsheetApp.getActive().getId();
  var same = props.getProperty('noticeSheetId') === ssId;       // 시트를 복사했으면 새로 찾음
  var inbox = same ? folderById_(props.getProperty('noticeFolderId')) : null;
  if (!inbox) inbox = childFolder_(sheetParent_(ssId), NOTICE.folder);
  var done = same ? folderById_(props.getProperty('noticeDoneFolderId')) : null;
  if (!done) done = childFolder_(inbox, NOTICE.doneFolder);
  props.setProperty('noticeSheetId', ssId);
  props.setProperty('noticeFolderId', inbox.getId());
  props.setProperty('noticeDoneFolderId', done.getId());
  return { inbox: inbox, done: done };
}
function folderById_(id) {
  if (!id) return null;
  try { var f = DriveApp.getFolderById(id); return f.isTrashed() ? null : f; } catch (e) { return null; }
}
function sheetParent_(ssId) {
  var it = DriveApp.getFileById(ssId).getParents();
  return it.hasNext() ? it.next() : DriveApp.getRootFolder();
}
function childFolder_(parent, name) {
  var it = parent.getFoldersByName(name);
  while (it.hasNext()) { var f = it.next(); if (!f.isTrashed()) return f; }
  return parent.createFolder(name);
}

// ----- 키 -----
function geminiKey_() {
  var k = str_(PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY'));
  if (!k) {
    var s = SpreadsheetApp.getActive().getSheetByName(TAB.SETTINGS);
    if (s) k = str_(s.getRange(CELL.GEMINI_KEY).getValue());
  }
  return /\s/.test(k) ? '' : k;
}

// ----- 메뉴 -----
// 메뉴 [공지 사진 지금 읽기] 와 자동 읽기(시간 트리거)가 함께 부르는 함수입니다.
function importNoticeImages(e) {
  var manual = !(e && typeof e === 'object' && ('triggerUid' in e || 'year' in e));
  if (manual) { try { SpreadsheetApp.getActive().toast('공지 사진을 읽는 중이에요. 잠시만 기다려 주세요.', '소통창구', 10); } catch (x) {} }
  var res = runNoticeImport_(manual);
  if (manual) {
    var msg = noticeReport_(res);
    try { SpreadsheetApp.getUi().alert('공지 사진 읽기', msg, SpreadsheetApp.getUi().ButtonSet.OK); } catch (x) {}
    if (res.notices + res.events > 0) { var ns = SpreadsheetApp.getActive().getSheetByName(TAB.NEWS); if (ns) SpreadsheetApp.getActive().setActiveSheet(ns); }
  }
  return res;
}

function 공지자동읽기() {
  var ui = SpreadsheetApp.getUi();
  var mine = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'importNoticeImages'; });
  if (mine.length) {
    mine.forEach(function (t) { ScriptApp.deleteTrigger(t); });
    ui.alert('공지 사진 자동 읽기를 껐어요', '이제 「' + NOTICE.folder + '」 폴더를 저절로 읽지 않아요. 필요할 때 메뉴 [공지 사진 지금 읽기]를 눌러요.', ui.ButtonSet.OK);
    return false;
  }
  noticeFolders_();
  ScriptApp.newTrigger('importNoticeImages').timeBased().everyMinutes(NOTICE.everyMinutes).create();
  ui.alert('공지 사진 자동 읽기를 켰어요',
    NOTICE.everyMinutes + '분마다 「' + NOTICE.folder + '」 폴더의 새 사진을 읽어서 소식·일정 탭에 ' + PENDING + '로 넣어요. 지금 이 계정으로 움직여요.' +
    (geminiKey_() ? '' : '\n\n아직 Gemini API 키가 없어요. 사용법 탭의 [공지 사진 읽기] 순서대로 키를 넣어 주세요. 키가 없으면 사진은 폴더에 그대로 있어요.') +
    '\n\n끄려면 이 메뉴를 한 번 더 누르세요.', ui.ButtonSet.OK);
  return true;
}

function 공지폴더열기() {
  var f = noticeFolders_(), url = String(f.inbox.getUrl()).replace(/"/g, '');
  var html = '<div style="font:14px/1.6 sans-serif;padding:4px">' +
    '<p>공지 사진이나 PDF를 이 폴더에 올려 주세요. 이 시트가 있는 드라이브 폴더 안에 있어요.</p>' +
    '<p><a href="' + url + '" target="_blank" rel="noopener" style="font-size:16px;font-weight:600">「' + NOTICE.folder + '」 폴더 열기</a></p>' +
    '<p style="color:#6b7684">다 읽은 파일은 그 안의 「' + NOTICE.doneFolder + '」 폴더로 옮겨져요. 이름, 전화번호처럼 사람을 알아볼 수 있는 내용이 보이는 사진은 올리지 마세요.</p></div>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(420).setHeight(220), '공지 넣기 폴더');
}

function 공지읽기기록보기() {
  var ss = SpreadsheetApp.getActive(), s = noticeLogSheet_();
  s.showSheet();
  ss.setActiveSheet(s);
}

// ----- 읽기 -----
function runNoticeImport_(manual) {
  var res = { busy: false, stop: '', files: 0, notices: 0, events: 0, failed: [], left: 0, nothing: false };
  var lock = LockService.getDocumentLock() || LockService.getScriptLock();   // 문서 잠금 (앱 요청이 쓰는 잠금과 따로)
  if (!lock.tryLock(1000)) { res.busy = true; return res; }
  var key = '';
  try {
    var start = Date.now(), props = PropertiesService.getScriptProperties(), f;
    try { f = noticeFolders_(); } catch (err) {
      res.stop = 'folder';
      noticeLogOnce_(manual, 'folder', '', '「' + NOTICE.folder + '」 폴더를 찾거나 만들지 못했어요. 메뉴 [시트 보기 좋게 정리하기]를 누르고 드라이브 권한을 허용해 주세요.');
      return res;
    }
    var files = noticeFiles_(f.inbox);
    if (!files.length) { res.nothing = true; return res; }
    key = geminiKey_();
    if (!key) {
      res.stop = 'nokey';
      noticeLogOnce_(manual, 'nokey', '', 'Gemini API 키가 없어서 사진 ' + files.length + '개를 읽지 못했어요. 「설정」 ' + CELL.GEMINI_KEY + ' 칸에 키를 넣어 주세요 (사용법 탭 참고).');
      return res;
    }
    var done = JSON.parse(props.getProperty('noticeDone') || '[]'), fails = JSON.parse(props.getProperty('noticeFail') || '{}');
    var tried = 0;
    for (var i = 0; i < files.length; i++) {
      var file = files[i], id = file.getId(), name = str_(file.getName()), upd = noticeStamp_(file);
      if (done.indexOf(id) >= 0) { moveNotice_(file, f.done, name); continue; }   // 넣은 뒤 옮기기만 실패했던 파일
      var fr = fails[id];
      if (fr && fr.u === upd && fr.n >= NOTICE.maxTries) continue;              // 여러 번 실패한 파일은 건너뜀
      if (tried >= NOTICE.perRun || Date.now() - start > NOTICE.timeBudgetMs) { res.left++; continue; }
      var mime = str_(file.getMimeType()).toLowerCase();
      if (NOTICE_TYPES.indexOf(mime) < 0) {
        fails[id] = { n: NOTICE.maxTries, u: upd };
        res.failed.push(name);
        noticeLog_(name, '읽을 수 없는 파일 형식이에요. JPG, PNG, WEBP, HEIC 사진이나 PDF로 올려 주세요. 이 파일은 건너뛰어요.');
        continue;
      }
      if ((Number(file.getSize()) || 0) > NOTICE.maxBytes) {
        fails[id] = { n: NOTICE.maxTries, u: upd };
        res.failed.push(name);
        noticeLog_(name, '파일이 너무 커요 (' + Math.round(NOTICE.maxBytes / 1048576) + 'MB까지). 사진을 작게 줄이거나 쪽을 나눠 다시 올려 주세요. 이 파일은 건너뛰어요.');
        continue;
      }
      tried++;
      var g = askGemini_(key, file, mime);
      if (!g.ok) {
        if (g.stop) {                                     // 키·사용량·구글 쪽 문제: 이번 실행은 여기서 멈춤 (파일 탓이 아님)
          res.stop = g.code;
          for (var j = i; j < files.length; j++) {           // 남은 파일 수 (여러 번 실패해 건너뛰는 파일은 빼고)
            var fj = fails[files[j].getId()];
            if (!(fj && fj.u === noticeStamp_(files[j]) && fj.n >= NOTICE.maxTries)) res.left++;
          }
          noticeLogOnce_(manual, g.code, '', g.why + ' 사진은 폴더에 그대로 있어요.');
          break;
        }
        var n = (fr && fr.u === upd ? fr.n : 0) + 1;
        fails[id] = { n: n, u: upd };
        res.failed.push(name);
        noticeLog_(name, g.why + (n >= NOTICE.maxTries ? ' ' + n + '번 실패해서 이 파일은 이제 건너뛰어요. 사진을 다시 찍어 새로 올리거나 직접 적어 주세요.' : ' 다음 번에 다시 읽어 볼게요.'));
        continue;
      }
      var add = addNoticeRows_(g.data, file);
      done.push(id);
      delete fails[id];
      res.files++; res.notices += add.notices; res.events += add.events;
      noticeLog_(name, add.notices + add.events ?
        '공지 ' + add.notices + '건, 일정 ' + add.events + '건을 ' + PENDING + '로 넣었어요.' + (add.noDate ? ' 날짜를 알 수 없는 일정 ' + add.noDate + '건은 뺐어요.' : '') :
        '공지나 일정을 찾지 못했어요' + (add.noDate ? ' (날짜를 알 수 없는 일정 ' + add.noDate + '건은 뺐어요)' : '') + '. 필요하면 직접 적어 주세요.');
      moveNotice_(file, f.done, name);
    }
    props.setProperty('noticeDone', JSON.stringify(done.slice(-100)));
    var keys = Object.keys(fails);
    if (keys.length > 60) keys.slice(0, keys.length - 60).forEach(function (k) { delete fails[k]; });
    props.setProperty('noticeFail', JSON.stringify(fails));
    if (!res.stop) props.deleteProperty('noticeLastStop');
    return res;
  } catch (err) {
    res.stop = 'error';
    noticeLog_('', '공지 사진을 읽다가 문제가 생겼어요: ' + scrub_(String(err && err.message || err), key).slice(0, 200));
    return res;
  } finally {
    lock.releaseLock();
  }
}

function noticeStamp_(file) { try { var d = file.getLastUpdated(); return d ? d.getTime() : 0; } catch (e) { return 0; } }

// 폴더 안의 파일(하위 폴더 제외)을 오래된 것부터
function noticeFiles_(folder) {
  var it = folder.getFiles(), out = [];
  while (it.hasNext() && out.length < 200) {
    var f = it.next();
    try { if (f.isTrashed()) continue; } catch (e) {}
    out.push(f);
  }
  var t = function (f) { try { return f.getDateCreated().getTime(); } catch (e) { return 0; } };
  return out.sort(function (a, b) { return t(a) - t(b); });
}

function moveNotice_(file, to, name) {
  try { file.moveTo(to); return true; } catch (e) {
    noticeLog_(name, '내용은 넣었지만 「' + NOTICE.doneFolder + '」 폴더로 옮기지 못했어요. 직접 옮겨 주세요 (다시 넣지는 않아요).');
    return false;
  }
}

// ----- Gemini -----
function noticePrompt_() {
  return [
    '이 사진(또는 PDF)은 직장 게시판에 붙은 공지문이에요. 오늘은 ' + today_() + ' 이에요.',
    '안에 있는 공지와 날짜가 있는 일정을 뽑아서, 아래 JSON 형식으로만 답해 주세요. 다른 말은 쓰지 마세요.',
    '{"notices":[{"title":"","body":"","category":""}],"events":[{"title":"","date":"","time":"","place":"","note":""}]}',
    '규칙:',
    '- notices: 알리는 내용. title은 30자 안의 짧은 제목, body는 핵심만 1~3문장의 쉬운 말(꾸밈 없는 글, 목록 기호·마크다운 없이).',
    '- category: 공지, 회의 결과, 행사, 안전 처럼 분명할 때만 짧게. 아니면 빈 문자열.',
    '- events: 날짜가 적힌 일정만. date는 YYYY-MM-DD. 사진에 연도가 없으면 연도를 짐작하지 말고 MM-DD로만 적어요. "다음 주 화요일"처럼 오늘 기준으로 정해지는 날짜는 계산해서 YYYY-MM-DD로.',
    '- time은 24시간 HH:MM, 없으면 빈 문자열. place는 장소, 없으면 빈 문자열. note는 꼭 필요한 한 줄, 없으면 빈 문자열.',
    '- 사진에 없는 내용은 지어내지 마세요. 사람 이름, 전화번호, 사번, 주소 같은 개인 정보는 옮기지 마세요.',
    '- 공지나 일정이 없으면 빈 배열로 답해요.'
  ].join('\n');
}

var NOTICE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    notices: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
      title: { type: 'STRING' }, body: { type: 'STRING' }, category: { type: 'STRING' } }, required: ['title', 'body'] } },
    events: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
      title: { type: 'STRING' }, date: { type: 'STRING' }, time: { type: 'STRING' }, place: { type: 'STRING' }, note: { type: 'STRING' } }, required: ['title', 'date'] } }
  },
  required: ['notices', 'events']
};

// 돌려주는 값: { ok: true, data } 또는 { ok: false, stop: 이번 실행을 멈출지, code, why: 기록에 남길 한 줄 }
// 키는 주소가 아니라 머리글(x-goog-api-key)로 보내서 오류 글이나 기록에 남지 않게 합니다.
function askGemini_(key, file, mime) {
  var model = str_(NOTICE.model).replace(/^models\//, '');
  var body = {
    contents: [{ role: 'user', parts: [
      { text: noticePrompt_() },
      { inlineData: { mimeType: mime === 'image/heif' ? 'image/heif' : mime, data: Utilities.base64Encode(file.getBlob().getBytes()) } }
    ] }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: NOTICE_SCHEMA, temperature: 0 }
  };
  var resp;
  try {
    var g = gemPost_(key, body); resp = g.resp; if (g.model) model = g.model;
    if (!resp) throw new Error('net');
  } catch (e) {
    return { ok: false, stop: true, code: 'net', why: 'Gemini에 연결하지 못했어요 (인터넷이나 구글 쪽 문제). 다음 번에 다시 읽어요.' };
  }
  var code = resp.getResponseCode(), text = String(resp.getContentText() || ''), json = null;
  try { json = JSON.parse(text); } catch (e) {}
  if (code !== 200) {
    var err = (json && json.error) || {}, detail = JSON.stringify(err.details || '') + ' ' + String(err.message || '');
    if (code === 429) return { ok: false, stop: true, code: 'quota', why: 'Gemini 무료 사용량을 다 썼거나 너무 자주 보냈어요. 남은 사진은 다음 번(늦어도 다음 날)에 다시 읽어요.' };
    if (code === 401 || code === 403 || (code === 400 && /API_KEY|API key/i.test(detail)))
      return { ok: false, stop: true, code: 'badkey', why: 'Gemini API 키가 맞지 않거나 쓸 수 없는 키예요. 새 키를 만들어 「설정」 ' + CELL.GEMINI_KEY + ' (또는 스크립트 속성 GEMINI_API_KEY)에 다시 넣어 주세요.' };
    if (code === 404) return { ok: false, stop: true, code: 'model', why: 'Gemini 모델 이름(' + model + ')을 찾지 못했어요. Apps Script 맨 위 설정 묶음의 NOTICE.model 을 지금 쓰는 모델 이름으로 바꿔 주세요.' };
    if (code >= 500) return { ok: false, stop: true, code: 'busy', why: 'Gemini 쪽이 잠시 바빠요 (오류 ' + code + '). 다음 번에 다시 읽어요.' };
    return { ok: false, stop: false, code: 'bad', why: 'Gemini가 이 파일을 받지 않았어요 (오류 ' + code + '). 사진이 깨졌거나 너무 크면 다시 찍어 올려 주세요.' };
  }
  var cand = json && json.candidates && json.candidates[0];
  if (!cand || !cand.content || !cand.content.parts) {
    return { ok: false, stop: false, code: 'blocked', why: 'Gemini가 이 파일의 내용을 돌려주지 않았어요. 사진을 다시 찍어 올리거나 직접 적어 주세요.' };
  }
  var out = cand.content.parts.map(function (p) { return p && p.text ? String(p.text) : ''; }).join('');
  try { return { ok: true, data: parseNotice_(out) }; }
  catch (e) { return { ok: false, stop: false, code: 'json', why: 'Gemini 답을 표로 바꾸지 못했어요 (형식이 맞지 않음).' }; }
}

// Gemini 답(JSON 글)을 검사해서 { notices, events } 로 돌려줍니다. 모양이 틀리면 에러.
function parseNotice_(text) {
  var t = str_(text).replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  var o = JSON.parse(t);
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('not an object');
  var ns = o.notices == null ? [] : o.notices, es = o.events == null ? [] : o.events;
  if (!Array.isArray(ns) || !Array.isArray(es)) throw new Error('not arrays');
  var one = function (v, n) { return str_(v).replace(/\s*\n\s*/g, ' ').slice(0, n); };
  return {
    notices: ns.filter(function (x) { return x && typeof x === 'object'; }).map(function (x) {
      return { title: one(x.title, 100), body: str_(x.body).slice(0, 1000), category: one(x.category, 20) };
    }).filter(function (x) { return x.title || x.body; }),
    events: es.filter(function (x) { return x && typeof x === 'object'; }).map(function (x) {
      return { title: one(x.title, 100), date: one(x.date, 20), time: one(x.time, 10), place: one(x.place, 60), note: one(x.note, 200) };
    }).filter(function (x) { return x.title; })
  };
}

// 날짜 맞추기: YYYY-MM-DD 는 그대로, 연도가 없으면(MM-DD) 오늘부터 1년 안의 가장 가까운 날. 못 읽으면 ''.
function noticeDate_(v, today) {
  var s = str_(v), y, m, d, m1;
  if ((m1 = /^(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*일?$/.exec(s))) { y = +m1[1]; m = +m1[2]; d = +m1[3]; }
  else if ((m1 = /^(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*일?$/.exec(s))) { m = +m1[1]; d = +m1[2]; }
  else return '';
  var fmt = function (yy) {
    var t = new Date(Date.UTC(yy, m - 1, d));
    if (t.getUTCFullYear() !== yy || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return '';
    return yy + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2);
  };
  if (y) return fmt(y);
  var ty = Number(today.slice(0, 4)), a = fmt(ty), b = fmt(ty + 1);
  if (a && a >= today) return a;                         // 올해 아직 안 지난 날
  return b && b < (ty + 1) + today.slice(4) ? b : '';    // 지났으면 내년 (1년 안일 때만)
}
function noticeTime_(v) {
  var m = /^(\d{1,2}):(\d{2})/.exec(str_(v));
  return m && +m[1] < 24 && +m[2] < 60 ? ('0' + m[1]).slice(-2) + ':' + m[2] : '';
}

// 소식·일정 탭 맨 아래에 '확인 대기'로 붙입니다. 열 위치: 소식 A~G, 일정 A~G (F 공개 여부, G 원본 링크)
function addNoticeRows_(data, file) {
  var today = today_(), url = String(file.getUrl() || '').replace(/"/g, '');
  var link = url ? '=HYPERLINK("' + url + '","원본 보기")' : '';
  var out = { notices: 0, events: 0, noDate: 0 };
  var news = sheet_(TAB.NEWS), ev = sheet_(TAB.EVENT);
  data.notices.forEach(function (n) {
    ensureCols_(news, 7);
    news.appendRow([today, safe_(n.category || '공지'), safe_(n.title || n.body.slice(0, 30)), safe_(n.body), '', PENDING, link]);
    out.notices++;
  });
  data.events.forEach(function (e) {
    var date = noticeDate_(e.date, today);
    if (!date) { out.noDate++; return; }
    var note = [noticeTime_(e.time), e.place, e.note].filter(function (x) { return str_(x); }).join(' · ');
    ensureCols_(ev, 7);
    ev.appendRow([safe_(e.title), '', date, '', safe_(note), PENDING, link]);
    out.events++;
  });
  return out;
}
function ensureCols_(s, n) { if (s.getMaxColumns() < n) s.insertColumnsAfter(s.getMaxColumns(), n - s.getMaxColumns()); }

// ----- 기록 -----
function noticeLogSheet_() {
  var ss = SpreadsheetApp.getActive(), s = ss.getSheetByName(TAB.IMPORT_LOG);
  if (!s) {
    s = ss.insertSheet(TAB.IMPORT_LOG);
    s.getRange(1, 1, 1, 3).setValues([['날짜', '파일', '결과']]).setFontWeight('bold');
    s.setFrozenRows(1);
    s.setColumnWidth(1, 100); s.setColumnWidth(2, 220); s.setColumnWidth(3, 560);
    s.setTabColor(LOOK.tabSet);
    try { s.hideSheet(); } catch (e) {}
  }
  return s;
}
// 한 줄 기록 (날짜만, 시각은 남기지 않음). 오래된 줄은 지웁니다.
function noticeLog_(name, msg) {
  var s = noticeLogSheet_();
  s.appendRow([today_(), safe_(str_(name).slice(0, 100)), safe_(str_(msg).slice(0, 500))]);
  var last = s.getLastRow(), keep = NOTICE.logKeep;
  if (last - 1 > keep + 50) {
    var rows = s.getRange(last - keep + 1, 1, keep, 3).getValues();
    s.getRange(2, 1, last - 1, 3).clearContent();
    s.getRange(2, 1, keep, 3).setValues(rows.map(function (r) { return [r[0], safe_(str_(r[1])), safe_(str_(r[2]))]; }));
  }
}
// 자동 읽기에서 같은 이유(키 없음, 사용량 초과 등)는 하루 한 번만 적습니다. 지금 읽기는 매번 적습니다.
function noticeLogOnce_(manual, code, name, msg) {
  var props = PropertiesService.getScriptProperties(), tag = code + ' ' + today_();
  if (!manual && props.getProperty('noticeLastStop') === tag) return;
  props.setProperty('noticeLastStop', tag);
  noticeLog_(name, msg);
}
function scrub_(s, key) { s = String(s); return key ? s.split(key).join('***') : s; }

// 지금 읽기를 누른 사람에게 보여 줄 쉬운 말
function noticeReport_(r) {
  if (r.busy) return '지금 다른 곳에서 공지 사진을 읽고 있어요. 1~2분 뒤에 다시 눌러 주세요.';
  if (r.stop === 'folder') return '「' + NOTICE.folder + '」 폴더를 찾거나 만들지 못했어요.\n메뉴 [시트 보기 좋게 정리하기]를 누르고, 드라이브 권한을 묻는 창이 뜨면 허용한 뒤 다시 눌러 주세요.';
  if (r.stop === 'nokey') return 'Gemini API 키가 없어요. 사진은 폴더에 그대로 있어요.\n\n1. aistudio.google.com 에 내 구글 계정으로 들어가 Get API key → Create API key 를 눌러요.\n2. 나온 키를 「설정」 탭 ' + CELL.GEMINI_KEY + ' 칸에 붙여 넣어요.\n3. 이 메뉴를 다시 눌러요.\n\n자세한 순서는 「사용법」 탭 [공지 사진 읽기]에 있어요.';
  if (r.nothing) return '「' + NOTICE.folder + '」 폴더에 새 사진이 없어요.\n메뉴 [공지 넣기 폴더 열기]로 폴더를 열어 사진이나 PDF를 올린 뒤 다시 눌러 주세요.';
  var lines = [];
  if (r.files) lines.push('사진 ' + r.files + '개를 읽어서 공지 ' + r.notices + '건, 일정 ' + r.events + '건을 ' + PENDING + '로 넣었어요.\n소식·일정 탭에서 내용을 확인하고 F열을 공개로 바꾸면 앱에 보여요.');
  if (r.failed.length) lines.push('읽지 못한 파일 ' + r.failed.length + '개: ' + r.failed.slice(0, 5).join(', ') + (r.failed.length > 5 ? ' …' : '') + '\n이유는 메뉴 [공지 읽기 기록 보기]에 있어요.');
  if (r.stop === 'badkey') lines.push('Gemini API 키가 맞지 않아요. 새 키를 만들어 「설정」 ' + CELL.GEMINI_KEY + ' 칸에 다시 넣어 주세요.');
  else if (r.stop === 'quota') lines.push('Gemini 무료 사용량을 다 썼어요. 남은 사진은 나중에(늦어도 다음 날) 다시 읽어요.');
  else if (r.stop === 'model') lines.push('Gemini 모델 이름이 맞지 않아요. 공지 읽기 기록을 보고 Apps Script 설정 묶음의 모델 이름을 바꿔 주세요.');
  else if (r.stop) lines.push('잠시 문제가 있어서 멈췄어요. 조금 뒤에 다시 눌러 주세요. (이유는 공지 읽기 기록에)');
  if (r.left) lines.push('남은 사진 ' + r.left + '개는 다음 번에 읽어요.');
  return lines.join('\n\n') || '새로 읽을 사진이 없어요. 전에 여러 번 실패한 파일은 건너뛰어요 (공지 읽기 기록 참고).';
}

// ===== 처음 설정 (다른 선거구가 복사해서 쓸 때) =====
// 선거구 이름·총원·입장 코드를 물어보고 「설정」 B10, B2, B1에 적은 뒤, 조합원에게 보낼 앱 링크를 보여 줍니다.
function 처음설정() {
  var ui = SpreadsheetApp.getUi(), s = sheet_(TAB.SETTINGS);
  var cur = { name: str_(s.getRange(CELL.DIST).getValue()), cap: str_(s.getRange(CELL.CAP).getValue()), code: str_(s.getRange(CELL.GATE).getValue()) };
  var ask = function (title, msg, now) {
    var r = ui.prompt(title, msg + (now ? '\n(지금 값: ' + now + ' — 그대로 두려면 비워 두고 확인)' : ''), ui.ButtonSet.OK_CANCEL);
    if (r.getSelectedButton() !== ui.Button.OK) return null;
    return r.getResponseText().trim();
  };
  var name = ask('처음 설정 1/3', '선거구 이름을 적어 주세요. 예: 3선거구', cur.name);
  if (name === null) return;
  var cap = ask('처음 설정 2/3', '총원(대의원 포함)을 숫자로 적어 주세요. 예: 25', cur.cap);
  if (cap === null) return;
  var code = ask('처음 설정 3/3', '조합원들이 넣을 입장 코드를 정해 주세요. 영문·숫자 4자 이상, 카톡 단톡방에만 공지하세요.', cur.code ? '(설정됨)' : '');
  if (code === null) return;
  if (name) s.getRange(CELL.DIST).setValue(name.slice(0, 30));
  if (cap) {
    var c = Number(cap.replace(/[^0-9]/g, ''));
    if (!c) ui.alert('총원은 숫자로 적어 주세요. 총원은 바꾸지 않았어요.');
    else s.getRange(CELL.CAP).setValue(c);
  }
  if (code) {
    if (normGate_(code).length < 4) ui.alert('입장 코드는 4자 이상이어야 해요. 입장 코드는 바꾸지 않았어요.');
    else s.getRange(CELL.GATE).setValue(normGate_(code));
  }
  if (!str_(s.getRange('A10').getValue())) s.getRange('A10').setValue('선거구 이름 (비우면 8선거구)');
  var link = shareLink_();
  var html = '<div style="font:14px/1.6 sans-serif;padding:6px"><p>저장했어요.</p><p><b>선거구 이름</b> ' + escHtml_(distName_()) +
    '<br><b>총원</b> ' + escHtml_(str_(s.getRange(CELL.CAP).getValue())) + '<br><b>입장 코드</b> ' + (gateCode_() ? '설정됨' : '없음(코드 없이 열림)') + '</p>' +
    '<p>조합원에게 보낼 앱 링크</p><textarea id="l" style="width:100%;height:70px;font:12px sans-serif;box-sizing:border-box">' + escHtml_(link) + '</textarea>' +
    '<button onclick="var t=document.getElementById(\'l\');t.select();document.execCommand(\'copy\')">복사</button></div>';
  ui.showModalDialog(HtmlService.createHtmlOutput(html).setWidth(460).setHeight(300), '처음 설정 완료');
}
// 설치형 앱 주소(설정 B6)가 있으면 그 주소에 이 선거구 서버를 붙여 보냅니다. 없으면 이 웹 앱 주소.
function shareLink_() {
  var s = SpreadsheetApp.getActive().getSheetByName(TAB.SETTINGS), front = s ? str_(s.getRange(CELL.NEXT_URL).getValue()) : '';
  var exec = appUrl_(), m = /\/macros\/s\/([A-Za-z0-9_-]+)\/exec/.exec(exec);
  if (/^https:\/\//.test(front) && m) return front.split(/[?#]/)[0].replace(/\/?$/, '/') + '?s=' + m[1];
  return exec;
}

// ==============================================================
//  자리 정리 · 차단 (누구인지 모르는 채로)
// ==============================================================
// - 날짜는 그 주 월요일로만 남겨, 언제 들어왔는지·언제 썼는지로 사람을 짐작하기 어렵게 합니다.
// - 「참여기록」은 들어온 순서가 드러나지 않게 자리 지문 순서로 섞어 둡니다.
// - 댓글·안건 제안에는 '차단용 표식'을 남깁니다. 표식은 글마다 달라서 같은 사람이 쓴 글끼리 묶어 볼 수 없고,
//   서버만 아는 비밀값으로만 풀립니다. 차단 목록에는 자리 지문을 한 번 더 바꾼 값만 남습니다.
// - 고충(블라인드)에는 표식을 남기지 않습니다.
function weekDate_() { return new Date(weekOf_(today_()) + 'T00:00:00+09:00'); }
function hideOrder_(s) { var last = s.getLastRow(); if (last > 2) s.getRange(2, 1, last - 1, 3).sort(1); }
// 자리 자동 넘겨주기 기준 (일). 스크립트 속성 seatIdleDays (60·90·180, 0 = 끔). 없으면 LIMIT.seatIdleDays(90).
var SEAT_AUTO = [60, 90, 180, 0], SEAT_MANUAL = [30, 60, 90];
function idleDays_() { var v = PropertiesService.getScriptProperties().getProperty('seatIdleDays'); return v == null || SEAT_AUTO.indexOf(Number(v)) < 0 ? LIMIT.seatIdleDays : Number(v); }
function refSecret_() {
  var p = PropertiesService.getScriptProperties(), k = p.getProperty('refKey');
  if (!k) { k = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); p.setProperty('refKey', k); }
  return k;
}
function refPad_(rowId) { return hex_(Utilities.computeHmacSha256Signature('ref:' + str_(rowId).toUpperCase(), refSecret_())).slice(0, 24); }
function xorHex_(a, b) { var o = ''; for (var i = 0; i < 24; i++) o += (parseInt(a.charAt(i), 16) ^ parseInt(b.charAt(i), 16)).toString(16); return o; }
function ref_(key, rowId) { var t = tok_(key); return t ? xorHex_(t, refPad_(rowId)) : ''; }
function refHead_(s, col) { var h = s.getRange(1, col); if (!str_(h.getValue())) h.setValue('차단용 표식 (누군지 알 수 없음, 지우지 마세요)'); }
function blockList_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('blocked') || '[]'); } catch (e) { return []; } }
function saveBlocks_(list) { PropertiesService.getScriptProperties().setProperty('blocked', JSON.stringify(list)); CacheService.getScriptCache().remove('blk'); }
function blockHash_(token) { return sha256_('blk:' + token).slice(0, 32); }
function notBlocked_(key) {
  var t = tok_(key);
  if (!t) return;
  var c = CacheService.getScriptCache(), hs = c.get('blk');
  if (hs === null) { hs = blockList_().map(function (b) { return b.h; }).join(','); c.put('blk', hs, 600); }
  if (hs && hs.split(',').indexOf(blockHash_(t)) >= 0) throw new Error('BLOCKED');
}
// 글 번호(C12, A3)로 그 글을 쓴 휴대폰 자리를 찾아 차단합니다. 대의원에게는 자리도 사람도 보이지 않습니다.
function blockByRow_(num) {
  num = str_(num).toUpperCase().replace(/\s+/g, '');
  var tab = /^C\d+$/.test(num) ? TAB.COMMENT : /^A\d+$/.test(num) ? TAB.ISSUE : '';
  if (!tab) return { ok: false, msg: '댓글(C번호)이나 안건 제안(A번호)만 차단할 수 있어요. 고충(G번호)은 블라인드라 차단 표식을 남기지 않아요.' };
  var col = tab === TAB.COMMENT ? 8 : 9, rows = rowsPad_(tab, col);
  var r = rows.filter(function (x) { return str_(x[0]).toUpperCase() === num; })[0];
  if (!r) return { ok: false, msg: num + ' 글을 찾지 못했어요.' };
  var ref = str_(r[col - 1]).toLowerCase();
  if (!/^[0-9a-f]{24}$/.test(ref)) {
    var rd = day_(r[tab === TAB.COMMENT ? 2 : 1]), old = /^\d{4}-\d{2}-\d{2}$/.test(rd) && rd < addDays_(today_(), -REF_KEEP_DAYS);
    if (old || ref === REF_GONE) return { ok: false, msg: num + ' 글은 올라온 지 ' + REF_KEEP_DAYS + '일이 지나 차단용 표식을 지웠어요. 그래서 이 글로는 차단할 수 없어요. 글 자체는 숨기거나 지울 수 있어요.' };
    return { ok: false, msg: num + ' 글에는 차단 표식이 없어요. (차단 기능 전에 쓴 글이거나 대의원이 직접 쓴 글)' };
  }
  // v20: 7일이 지난 글은 정리가 아직 안 돌았어도 차단하지 않고, 표식을 바로 지워요
  var rd2 = day_(r[tab === TAB.COMMENT ? 2 : 1]);
  if (/^\d{4}-\d{2}-\d{2}$/.test(rd2) && rd2 < addDays_(today_(), -REF_KEEP_DAYS)) {
    var rr = rowsPad_(tab, col).map(function (x, i) { return [x, i + 2]; }).filter(function (x) { return str_(x[0][0]).toUpperCase() === num; })[0];
    if (rr) sheet_(tab).getRange(rr[1], col).setValue(REF_GONE);
    return { ok: false, msg: num + ' 글은 올라온 지 ' + REF_KEEP_DAYS + '일이 지나 차단용 표식을 지웠어요. 그래서 이 글로는 차단할 수 없어요. 글 자체는 숨기거나 지울 수 있어요.' };
  }
  var h = blockHash_(xorHex_(ref, refPad_(num))), list = blockList_();
  if (list.some(function (b) { return b.h === h; })) return { ok: true, msg: '이미 차단된 자리예요.' };
  list.push({ h: h, by: num, d: today_() });
  saveBlocks_(list);
  return { ok: true, msg: num + ' 글을 쓴 자리를 차단했어요. 그 휴대폰은 이제 글·댓글·공감·신고를 할 수 없고, 앱에 「이용이 제한된 자리예요. 대의원에게 문의하세요.」가 떠요. 누구인지는 대의원도 알 수 없어요.' };
}
function unblock_(num) {
  num = str_(num).toUpperCase().replace(/\s+/g, '');
  var list = blockList_(), keep = num === '전체' || num === 'ALL' ? [] : list.filter(function (b) { return b.by !== num; });
  if (keep.length === list.length) return { ok: false, msg: num + '로 차단한 자리가 없어요.' };
  saveBlocks_(keep);
  return { ok: true, msg: (list.length - keep.length) + '자리의 차단을 풀었어요.' };
}
function 자리차단() {
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('자리 차단', '문제가 된 댓글 번호(예: C12)나 안건 제안 번호(예: A3)를 적어 주세요.\n그 글을 쓴 휴대폰 자리를 막아요. 누구인지는 대의원도 알 수 없어요.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var out = withLock_(function () { return blockByRow_(r.getResponseText()); });
  ui.alert(out.msg + (out.ok ? '\n\n글 자체를 숨기려면 댓글 E열을 숨김, 안건 F열을 비공개로 바꿔 주세요.' : ''));
}
function 차단풀기() {
  var ui = SpreadsheetApp.getUi(), list = blockList_();
  if (!list.length) return ui.alert('차단된 자리가 없어요.');
  var r = ui.prompt('차단 풀기', '지금 차단된 자리 (차단할 때 적은 글 번호 · 날짜)\n' + list.map(function (b) { return '- ' + b.by + ' · ' + b.d; }).join('\n') + '\n\n풀 글 번호를 적어 주세요. 모두 풀려면 「전체」.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  ui.alert(withLock_(function () { return unblock_(r.getResponseText()); }).msg);
}
function 코드바꾸고모두재입장() {
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('입장 코드 바꾸고 모두 다시 입장', '새 입장 코드를 적어 주세요 (영문·숫자 4자 이상).\n확인을 누르면 모든 자리가 비워지고, 모두 새 코드로 다시 들어와야 해요. 차단은 그대로 남아요.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var code = normGate_(r.getResponseText());
  if (code.length < 4) return ui.alert('입장 코드는 4자 이상이어야 해요. 아무것도 바꾸지 않았어요.');
  if (code === gateCode_()) return ui.alert('지금과 같은 코드예요. 다른 코드를 적어 주세요.');
  sheet_(TAB.SETTINGS).getRange(CELL.GATE).setValue(code);
  clearSeats_(function () { return false; }); waitClear_();
  ui.alert('입장 코드를 바꾸고 자리를 모두 비웠어요.\n카톡 단톡방에 새 코드를 공지해 주세요. 예:\n\n[' + distName_() + ' 소통창구] 입장 코드가 바뀌었어요. 앱을 열고 새 코드 ' + code + ' 를 넣어 주세요.');
}

// ==============================================================
//  대표 테스트 모드 (「설정」 B11 = 대표 테스트 코드)
// ==============================================================
// 입장 화면에 이 코드를 넣으면 실제 앱을 그대로 써 볼 수 있어요. 자리를 쓰지 않고(총원에 안 셈),
// 쓴 글·댓글·기록에는 '테스트' 표시가 붙어 다른 사람에게 보이지 않아요. B1(입장 코드)을 바꿔도 그대로예요.
var TEST_MARK = '테스트';
var TEST_HEAD = '테스트 (대표 테스트 코드로 쓴 줄 · 남에게 안 보임)';
var _testCode = null;
function testCol_(tab) { return tab === TAB.GRIEV ? 12 : tab === TAB.ISSUE ? 10 : tab === TAB.COMMENT ? 9 : tab === TAB.BACKUP ? 6 : 0; }
function testCode_() { return normGate_(set_(CELL.TEST)); }
function isTest_(key) { var t = testCode_(); return t.length >= 4 && normGate_(str_(key).split('|')[0]) === t; }
// 테스트 모드의 자리 지문은 실제 자리와 다르게 만듭니다 (테스트로 차단해도 진짜 자리는 안 막힘)
function tok_(key) { var t = seatKey_(str_(key).split('|')[1]); if (!t) return ''; return isTest_(key) ? sha256_('test8:' + t).slice(0, 24) : t; }
function isTestRow_(r, tab) { return str_(r[testCol_(tab) - 1]) === TEST_MARK; }
// test가 아니면 테스트 줄을 빼고 읽습니다
function rowsT_(tab, cols, test) {
  var n = testCol_(tab);
  return rowsPad_(tab, Math.max(cols, n)).filter(function (r) { return test || str_(r[n - 1]) !== TEST_MARK; })
    .map(function (r) { return r.slice(0, cols); });
}
function testHead_(s, tab) { var h = s.getRange(1, testCol_(tab)); if (!str_(h.getValue())) h.setValue(TEST_HEAD); }
function newTestCode_() {
  var hex = (Utilities.getUuid() + Utilities.getUuid()).replace(/[^0-9a-f]/g, ''), out = '';
  for (var i = 0; out.length < 6 && i + 1 < hex.length; i += 2) { var b = parseInt(hex.substr(i, 2), 16); if (b < 224) out += CODE_ABC.charAt(b % 32); }
  return out;
}
function countTest_() {
  var out = {}, ss = SpreadsheetApp.getActive();
  [TAB.GRIEV, TAB.ISSUE, TAB.COMMENT, TAB.BACKUP].forEach(function (tab) {
    var s = ss.getSheetByName(tab), c = testCol_(tab), n = 0;
    if (s && s.getLastRow() >= 2 && s.getMaxColumns() >= c) s.getRange(2, c, s.getLastRow() - 1, 1).getValues().forEach(function (r) { if (str_(r[0]) === TEST_MARK) n++; });
    out[tab] = n;
  });
  return out;
}
// '테스트' 표시가 붙은 줄만 지웁니다 (진짜 글은 건드리지 않음). 테스트 안건의 처리기록·테스트 차단도 함께 지웁니다.
function clearTestRows_() {
  return withLock_(function () {
    var ss = SpreadsheetApp.getActive(), out = { total: 0 }, ids = [];
    [TAB.GRIEV, TAB.ISSUE, TAB.COMMENT, TAB.BACKUP].forEach(function (tab) {
      var s = ss.getSheetByName(tab), c = testCol_(tab), n = 0;
      out[tab] = 0;
      if (!s) return;
      var last = s.getLastRow();
      if (last < 2 || s.getMaxColumns() < c) return;
      var v = s.getRange(2, 1, last - 1, c).getValues();
      if (s.getMaxRows() <= last) s.insertRowsAfter(s.getMaxRows(), 1);   // 마지막 줄도 지울 수 있게
      for (var i = v.length - 1; i >= 0; i--) if (str_(v[i][c - 1]) === TEST_MARK) {
        if (tab !== TAB.BACKUP) ids.push(str_(v[i][0]).toUpperCase());
        s.deleteRow(i + 2); n++;
      }
      out[tab] = n; out.total += n;
    });
    var h = ss.getSheetByName(TAB.HIST); out.hist = 0;
    if (h && h.getLastRow() >= 2) {
      var hv = h.getRange(2, 1, h.getLastRow() - 1, 1).getValues();
      if (h.getMaxRows() <= h.getLastRow()) h.insertRowsAfter(h.getMaxRows(), 1);
      for (var j = hv.length - 1; j >= 0; j--) { var id = str_(hv[j][0]).toUpperCase(); if (/^A\d+$/.test(id) && ids.indexOf(id) >= 0) { h.deleteRow(j + 2); out.hist++; } }
    }
    var list = blockList_(), keep = list.filter(function (b) { return ids.indexOf(b.by) < 0; });
    out.blocks = list.length - keep.length;
    if (out.blocks) saveBlocks_(keep);
    bump_();
    return out;
  });
}
// 앱에서도 테스트 코드로만 부를 수 있음 (테스트 줄만 지움)
function clearTest(key) { if (!isTest_(key)) throw new Error('NEED_CODE'); return clearTestRows_(); }
function 테스트기록모두지우기() {
  var ui = SpreadsheetApp.getUi(), c = countTest_();
  var all = c[TAB.GRIEV] + c[TAB.ISSUE] + c[TAB.COMMENT] + c[TAB.BACKUP];
  if (!all) return ui.alert('지울 테스트 기록이 없어요.');
  if (ui.alert('테스트 기록을 모두 지울까요?', '대표 테스트 코드로 쓴 줄만 지워요 (진짜 글은 그대로).\n고충 ' + c[TAB.GRIEV] + ' · 안건 ' + c[TAB.ISSUE] + ' · 댓글 ' + c[TAB.COMMENT] + ' · 되찾기 기록 ' + c[TAB.BACKUP] + '줄\n테스트 안건의 처리기록과 테스트로 한 차단도 함께 지워요.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  var o = clearTestRows_();
  ui.alert('테스트 기록 ' + o.total + '줄을 지웠어요. (처리기록 ' + o.hist + '줄, 차단 ' + o.blocks + '개 포함 정리)');
}
function 테스트코드새로만들기() {
  var ui = SpreadsheetApp.getUi(), s = sheet_(TAB.SETTINGS), gate = gateCode_(), code = newTestCode_();
  while (code === gate) code = newTestCode_();
  if (ui.alert('대표 테스트 코드를 새로 만들까요?', '예전 테스트 코드로 들어와 있던 휴대폰은 새 코드를 넣어야 해요. 입장 코드(B1)와 진짜 자리는 그대로예요.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  var a = s.getRange(CELL.TEST).getRow();
  if (!str_(s.getRange(a, 1).getValue())) s.getRange(a, 1).setValue('대표 테스트 코드');
  s.getRange(CELL.TEST).setValue(code);
  _set = null; bump_();
  ui.alert('새 대표 테스트 코드: ' + code + '\n\n앱 입장 화면에 이 코드를 넣으면 테스트 모드로 들어가요. 다른 사람에게 알려 주지 마세요.');
}

// ==============================================================
//  대의원 모드 (앱에서 관리하기)
// ==============================================================
// 대의원 코드(20자)의 기준은 스크립트 속성 adminCode. 「설정」 B12 칸은 보기용 (손으로 바꾸면 새 무작위 코드로 바뀜). 메뉴 [대의원 코드 보기 / 새로 만들기].
// 앱은 코드를 한 번만 보내고, 12시간짜리 세션 표(토큰)를 받아 씁니다. 서버에는 토큰의 해시만 남아요.
// 코드를 새로 만들면 모든 세션이 바로 끊겨요. 틀린 코드 5번마다 잠금이 15분 → 1시간 → 6시간 → 24시간으로 길어져요.
// 대의원 모드도 자리 코드·차단용 표식·확인코드는 보여 주지 않아요 (누가 썼는지는 대의원도 모름).
var ADM = { hours: 12, maxSessions: 20, locks: [15, 60, 360, 1440], geminiPer10m: 10, geminiPerDay: 40, uploadMax: 7000000 };
function admProps_() { return PropertiesService.getScriptProperties(); }
function admCode_() { return normAdm_(admProps_().getProperty('adminCode')); }
function admGen_() { return Number(admProps_().getProperty('adminGen') || 0); }
function normAdm_(v) { return str_(v).toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function newAdminCode_() {
  var hex = (Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid()).replace(/[^0-9a-f]/g, ''), out = '';
  for (var i = 0; out.length < 20 && i + 1 < hex.length; i += 2) { var b = parseInt(hex.substr(i, 2), 16); if (b < 224) out += CODE_ABC.charAt(b % 32); }
  if (out.length < 20) throw new Error('코드를 만들지 못했어요. 다시 해 주세요');
  return out;
}
function fmtAdm_(c) { return c.replace(/(.{4})(?=.)/g, '$1-'); }
function setAdminCode_(code) {
  var p = admProps_();
  p.setProperty('adminCode', code);
  p.setProperty('adminGen', String(admGen_() + 1));   // 예전 세션 모두 무효
  p.deleteProperty('admS');
  p.deleteProperty('admL');
  p.deleteProperty('admTM');   // 대의원 코드가 바뀌면 테스트 모드도 모두 꺼짐
  admCellWrite_(code);
}
// 「설정」 B12 대의원 코드 칸 (아이폰 시트 앱에는 직접 만든 메뉴가 안 보여서, 칸으로도 볼 수 있게 함)
// 서버 기준은 언제나 스크립트 속성 adminCode. 칸은 보여 주기만 해요. 앱 응답에는 절대 넣지 않아요.
// 칸이 속성과 다르면(손으로 고침·지움·시트 복사) 그 값은 쓰지 않고, 새 무작위 코드를 만들어 칸에 적고 모든 대의원 로그인을 끊어요.
//  → 칸을 지우거나 아무 글자나 넣으면 = 대의원 코드 새로 만들기 (폰 분실·코드 샘 때 아이폰에서도 가능).
function admCellWrite_(code) {
  var s = SpreadsheetApp.getActive().getSheetByName(TAB.SETTINGS);
  if (!s) return;
  var b = s.getRange(CELL.ADMIN), row = b.getRow();
  if (!str_(s.getRange(row, 1).getValue())) s.getRange(row, 1).setValue('대의원 코드');
  s.getRange(row, 3).setValue('앱 대의원 모드 코드. 시트를 남과 공유하지 마세요');
  b.setValue(code ? fmtAdm_(code) : '');
  admProps_().setProperty('admCellV', '1');
}
// 칸과 속성을 맞춰요. 바꿨으면 true. (잠금 안에서 부르세요)
function admSync_() {
  var s = SpreadsheetApp.getActive().getSheetByName(TAB.SETTINGS);
  if (!s) return false;
  var want = admCode_(), cell = normAdm_(s.getRange(CELL.ADMIN).getValue());
  if (want && cell === want) return false;
  if (!want && !cell) return false;                                   // 아직 대의원 코드가 없는 새 시트
  if (want && !admProps_().getProperty('admCellV')) { admCellWrite_(want); return false; }   // 처음 한 번: 지금 코드를 칸에 적기
  setAdminCode_(newAdminCode_());                                     // 손으로 고침·지움·복사된 시트 → 새 코드
  return true;
}
function admSyncIfNeeded_() {
  var s = SpreadsheetApp.getActive().getSheetByName(TAB.SETTINGS);
  if (!s) return false;
  var want = admCode_(), cell = normAdm_(s.getRange(CELL.ADMIN).getValue());
  if (want && cell === want) return false;
  return withLock_(admSync_);
}
// 시트에서 B12 칸을 고치면 바로 새 코드로 바꿔요 (단순 트리거: 권한 허락 없이 아이폰 앱에서도 동작)
function onEdit(e) {
  try {
    if (!e || !e.range) return;
    var r = e.range, sh = r.getSheet();
    if (sh.getName() !== TAB.SETTINGS) return;
    var row = sh.getRange(CELL.ADMIN).getRow();
    if (r.getRow() > row || r.getLastRow() < row || r.getColumn() > 2 || r.getLastColumn() < 2) return;
    if (withLock_(admSync_)) e.source.toast('대의원 코드를 새로 만들었어요. 들어와 있던 대의원 모드는 모두 나가졌어요. 새 코드는 B12 칸에 있어요.', '대의원 코드', 8);
  } catch (err) {}
}
function admSessions_() { try { return JSON.parse(admProps_().getProperty('admS') || '[]'); } catch (e) { return []; } }
// 처음 한 번만: 대의원 코드가 아직 없을 때, 대표 테스트 코드를 아는 사람이 코드를 정해 둘 수 있어요 (그 뒤로는 거절).
function adminSetup(testKey, code) {
  if (!isTest_(testKey)) throw new Error('NEED_CODE');
  code = normAdm_(code);
  if (!/^[A-HJ-NP-Z2-9]{20}$/.test(code)) throw new Error('잘못된 요청입니다');
  return withLock_(function () { if (admCode_()) throw new Error('이미 정해져 있어요'); setAdminCode_(code); return true; });
}
function adminLogin(code) {
  code = normAdm_(code);
  return withLock_(function () {
    admSync_();
    var p = admProps_(), want = admCode_(), now = Date.now();
    var st = JSON.parse(p.getProperty('admL') || '{"n":0,"l":0,"u":0}');
    if (st.u > now) throw new Error('ADMLOCK:' + Math.ceil((st.u - now) / 60000));
    if (!want || code !== want) {
      st.n++;
      if (st.n % 5 === 0) { st.u = now + ADM.locks[Math.min(st.l, ADM.locks.length - 1)] * 60000; st.l++; }
      p.setProperty('admL', JSON.stringify(st));
      if (st.u > now) throw new Error('ADMLOCK:' + Math.ceil((st.u - now) / 60000));
      throw new Error('ADM_WRONG:' + (5 - st.n % 5));
    }
    if (st.n || st.l) p.deleteProperty('admL');
    var tok = (Utilities.getUuid() + Utilities.getUuid()).replace(/[^0-9a-f]/g, '').slice(0, 64);
    var g = admGen_(), exp = now + ADM.hours * 3600e3;
    var list = admSessions_().filter(function (x) { return x.e > now && x.g === g; }).slice(-(ADM.maxSessions - 1));
    list.push({ h: sha256_('adm:' + tok), e: exp, g: g });
    p.setProperty('admS', JSON.stringify(list));
    return { token: tok, exp: exp };
  });
}
function admCheck_(tok) {
  tok = str_(tok);
  if (!/^[0-9a-f]{64}$/.test(tok)) throw new Error('ADM_NEED');
  admSyncIfNeeded_();
  var h = sha256_('adm:' + tok), g = admGen_(), now = Date.now();
  if (!admSessions_().some(function (x) { return x.h === h && x.e > now && x.g === g; })) throw new Error('ADM_NEED');
  return h;
}
function admin(token, action, a) {
  var h = admCheck_(token);
  throttle_('rate_adm', 3000);
  a = a && typeof a === 'object' && !Array.isArray(a) ? a : {};
  var map = admActions_();
  if (!Object.prototype.hasOwnProperty.call(map, action)) throw new Error('알 수 없는 요청입니다');
  // 대의원 테스트 모드: 이 세션이 켜 둔 동안만 「테스트_」 탭으로 보냄. 화면이 아는 상태(_tm)와 다르면 아무것도 바꾸지 않고 멈춤
  _TM = tmLeft_(h) > 0;
  blindCleanMaybe_();   // v20: 하루 한 번 정리 (테스트 모드면 「테스트_」 탭만)
  var tm = a._tm; delete a._tm;
  if (tm !== undefined && !TM_FREE[action] && !!Number(tm) !== _TM) throw new Error('TM_CHANGED');
  if (_TM && TM_BLOCK[action]) throw new Error(TM_NO);
  return map[action](a, h);
}
function txt_(v, n) { return str_(v).slice(0, n); }
function findRow_(tab, id, cols) {
  var s = sheet_(tab), last = s.getLastRow();
  if (last < 2) return null;
  var v = s.getRange(2, 1, last - 1, Math.min(cols, s.getMaxColumns())).getValues();
  for (var i = 0; i < v.length; i++) if (str_(v[i][0]).toUpperCase() === id) { while (v[i].length < cols) v[i].push(''); return { s: s, row: i + 2, v: v[i] }; }
  return null;
}
function delRow_(s, row) { if (s.getMaxRows() <= s.getLastRow()) s.insertRowsAfter(s.getMaxRows(), 1); s.deleteRow(row); }
function lastStage_(id) {
  var h = rowsPad_(TAB.HIST, 4).map(function (r, k) { r.k = k; return r; }).filter(function (r) { return str_(r[0]).toUpperCase() === id && ALL_STAGES.indexOf(str_(r[2])) >= 0; });
  h.sort(function (a, b) { return histCmp_(day_(a[1]), day_(b[1]), a.k, b.k); });
  return h.length ? str_(h[h.length - 1][2]) : '접수';
}
var ADM_TABS = {
  news: { tab: 'NEWS', cols: 9, keys: ['date', 'kind', 'title', 'body', 'pin', 'show', 'src', 'popFrom', 'popTo'], need: 'title' },
  event: { tab: 'EVENT', cols: 9, keys: ['title', 'kind', 'date', 'end', 'note', 'show', 'src', 'popFrom', 'popTo'], need: 'title' },
  meet: { tab: 'MEET', cols: 10, keys: ['id', 'date', 'title', 'desc', 'issue', 'poll', 'pollResult', 'major', 'myVote', 'result'], need: 'title' }
};
function admRowVals_(spec, v) {
  var o = {};
  spec.keys.forEach(function (k, i) { var x = v[i]; o[k] = x instanceof Date ? day_(x) : str_(x); });
  if (/^=HYPERLINK/i.test(o.src || '')) o.src = '원본 있음';
  return o;
}
function admChk_(spec, o) { return str_(o[spec.keys[0]]) + '|' + str_(o[spec.need]); }
function admActions_() {
  var map = {
    logout: function (a, h) {
      withLock_(function () { admProps_().setProperty('admS', JSON.stringify(admSessions_().filter(function (x) { return x.h !== h; }))); });
      tmSet_(h, false);   // 나가면 테스트 모드도 꺼짐
      return true;
    },
    // ----- 대의원 테스트 모드 -----
    testModeGet: function (a, h) { return tmState_(h); },
    testModeSet: function (a, h) { tmSet_(h, !!a.on); if (a.on) tmEnsureAll_(); _TM = !!a.on; return tmState_(h); },
    testDataClear: function () { var mt = mealTrashTest_(), pt = prodTrashTest_(), out = tmClear_(); out.mealFiles = mt; out.prodFiles = pt; return out; },
    // ----- 팝업 공지 내리기 (H·I열만 비움, 소식·일정 글은 그대로) -----
    popOff: function (a) {
      var spec = ADM_TABS[a.tab];
      if (!spec || (a.tab !== 'news' && a.tab !== 'event')) throw new Error('잘못된 요청입니다');
      return withLock_(function () {
        var s = sheet_(TAB[spec.tab]), row = Number(a.row) || 0;
        if (row < 2 || row > s.getLastRow()) throw new Error('그 줄이 없어요. 새로고침해 주세요');
        var cur = admRowVals_(spec, rowsPadAt_(s, row, spec.cols));
        if (admChk_(spec, cur) !== str_(a.check)) throw new Error('그 사이에 시트가 바뀌었어요. 새로고침해 주세요');
        if (s.getMaxColumns() >= POP.col + 1) s.getRange(row, POP.col, 1, 2).setValues([['', '']]);
        return true;
      });
    },
    // ----- 식사메뉴 -----
    mealList: function () { return mealList_(); },
    mealUpload: function (a) { return mealUpload_(a); },
    mealOff: function (a) { return mealOff_(a); },
    photoOcr: function (a) { return photoOcr_(a); },
    aiParseEvents: function (a) { return aiParseEvents_(a); },
    mealImg: function (a) { return mealImg_(a.k); },
    // ----- 주간생산계획 -----
    prodList: function () { return prodList_(); },
    prodUpload: function (a) { return prodUpload_(a); },
    prodOff: function (a) { return prodOff_(a); },
    prodImg: function (a) { return prodImg_(a.k); },
    testSeed: function () { return tmSeed_(); },
    stats: function (a, h) {
      var j = joined_(), g = rowsPad_(TAB.GRIEV, 12).filter(function (r) { return str_(r[0]); });
      var is = rowsPad_(TAB.ISSUE, 10).filter(function (r) { return str_(r[0]); });
      var cm = rowsPad_(TAB.COMMENT, 9).filter(function (r) { return str_(r[0]) && str_(r[4]) !== DELETED; });
      var real = function (r, tab) { return !isTestRow_(r, tab); };
      return {
        dist: distName_(), gate: gateCode_(), today: today_(), tm: tmState_(h),
        seats: { all: j.all, week: j.week, month: j.month, cap: j.total, auto: idleDays_() },
        griev: { all: g.filter(function (r) { return real(r, TAB.GRIEV); }).length,
          open: g.filter(function (r) { return real(r, TAB.GRIEV) && str_(r[7]) !== '답변 완료'; }).length,
          fresh: g.filter(function (r) { return real(r, TAB.GRIEV) && (str_(r[7]) || '접수') === '접수'; }).length },
        issues: { pending: is.filter(function (r) { return real(r, TAB.ISSUE) && str_(r[5]) === '검토 대기'; }).length,
          open: is.filter(function (r) { return real(r, TAB.ISSUE) && str_(r[5]) === '공개'; }).length },
        comments: { reported: cm.filter(function (r) { return real(r, TAB.COMMENT) && (Number(r[5]) || 0) > 0 && str_(r[4]) !== '숨김'; }).length,
          hidden: cm.filter(function (r) { return real(r, TAB.COMMENT) && (str_(r[4]) === '숨김' || (Number(r[5]) || 0) >= HIDE_REPORTS); }).length },
        pendingNotice: rowsPad_(TAB.NEWS, 6).concat(rowsPad_(TAB.EVENT, 6)).filter(function (r) { return pending_(r[5]); }).length,
        blocks: blockList_().length, test: countTest_(), gemini: !!geminiKey_(), wait: waitList_().length, waitWarn: WAIT.warn, push: pushCount_(),
        act: activity_(j, g.filter(function (r) { return real(r, TAB.GRIEV); }), is.filter(function (r) { return real(r, TAB.ISSUE); }), cm.filter(function (r) { return real(r, TAB.COMMENT); }))
      };
    },
    // ----- 고충 (확인코드는 보내지 않음) -----
    grievList: function () {
      return rowsPad_(TAB.GRIEV, 13).filter(function (r) { return str_(r[0]) && str_(r[12]) !== DELETED; }).map(function (r) {
        return { num: str_(r[0]).toUpperCase(), week: day_(r[1]).replace(/\s*주$/, ''), kind: str_(r[2]), cat: str_(r[3]), title: str_(r[4]), body: str_(r[5]),
          stage: str_(r[7]) || '접수', reply: str_(r[8]), link: str_(r[9]).toUpperCase(), memo: str_(r[10]), test: isTestRow_(r, TAB.GRIEV), hid: str_(r[12]) === '숨김' };
      }).reverse();
    },
    grievSave: function (a) {
      var num = normNum_(a.num), stage = str_(a.stage), link = str_(a.link).toUpperCase().replace(/\s+/g, '');
      if (G_STAGES.indexOf(stage) < 0) throw new Error('처리 단계를 골라 주세요');
      if (link && !/^A\d+$/.test(link)) throw new Error('연결 안건은 A번호로 적어 주세요 (예: A3)');
      return withLock_(function () {
        var f = findRow_(TAB.GRIEV, num, 11);
        if (!f) throw new Error(num + ' 글이 없어요');
        f.s.getRange(f.row, 8, 1, 4).setValues([[stage, safe_(txt_(a.reply, 2000)), link, safe_(txt_(a.memo, 1000))]]);
        return true;
      });
    },
    grievToIssue: function (a) {
      var num = normNum_(a.num), cat = CATS.indexOf(str_(a.cat)) >= 0 ? str_(a.cat) : '기타';
      var title = txt_(a.title, 60), body = txt_(a.body, 2000), state = ISSUE_STATES.indexOf(str_(a.state)) >= 0 ? str_(a.state) : '공개';
      if (!title || body.length < 5) throw new Error('공개할 제목과 내용을 적어 주세요 (원문은 그대로 비공개예요)');
      return withLock_(function () {
        var f = findRow_(TAB.GRIEV, num, 12);
        if (!f) throw new Error(num + ' 글이 없어요');
        var t = isTestRow_(f.v, TAB.GRIEV), s = sheet_(TAB.ISSUE), n = 'A' + nextNum_(s, 'A');
        s.appendRow([n, today_(), cat, safe_((t && !/^\[테스트\]/.test(title) ? '[테스트] ' : '') + title), safe_(body), state, 0, '고충에서', '', t ? TEST_MARK : '']);
        if (t) testHead_(s, TAB.ISSUE);
        f.s.getRange(f.row, 10).setValue(n);
        return n;
      });
    },
    // ----- 안건 -----
    issueList: function () {
      var st = {};
      rowsPad_(TAB.HIST, 4).forEach(function (r, k) { var id = str_(r[0]).toUpperCase(); if (id && ALL_STAGES.indexOf(str_(r[2])) >= 0) (st[id] = st[id] || []).push({ d: day_(r[1]), s: str_(r[2]), n: str_(r[3]), k: k }); });
      return rowsPad_(TAB.ISSUE, 10).filter(function (r) { return str_(r[0]) && str_(r[5]) !== DELETED; }).map(function (r) {
        var id = str_(r[0]).toUpperCase(), h = (st[id] || []).sort(function (x, y) { return histCmp_(x.d, y.d, x.k, y.k); }).map(function (x) { return { d: x.d, s: x.s, n: x.n }; });
        return { id: id, date: day_(r[1]), cat: str_(r[2]), title: str_(r[3]), body: str_(r[4]), state: str_(r[5]) || '검토 대기', likes: Number(r[6]) || 0,
          src: srcName_(r[7]), test: isTestRow_(r, TAB.ISSUE), stage: h.length ? h[h.length - 1].s : '접수', history: h };
      }).reverse();
    },
    issueSave: function (a) {
      var id = str_(a.id).toUpperCase(), cat = CATS.indexOf(str_(a.cat)) >= 0 ? str_(a.cat) : '기타';
      var title = txt_(a.title, 60), body = txt_(a.body, 2000), state = str_(a.state);
      if (ISSUE_STATES.indexOf(state) < 0) throw new Error('공개 여부를 골라 주세요');
      if (!title) throw new Error('제목을 적어 주세요');
      return withLock_(function () {
        if (!id) {
          var s = sheet_(TAB.ISSUE), n = 'A' + nextNum_(s, 'A');
          s.appendRow([n, today_(), cat, safe_(title), safe_(body), state, 0, '대의원', '', '']);
          return n;
        }
        var f = findRow_(TAB.ISSUE, id, 6);
        if (!f || str_(f.v[5]) === DELETED) throw new Error(id + ' 안건이 없어요');
        f.s.getRange(f.row, 3, 1, 4).setValues([[cat, safe_(title), safe_(body), state]]);
        return id;
      });
    },
    issueMerge: function (a) {
      var id = str_(a.id).toUpperCase(), into = str_(a.into).toUpperCase().replace(/\s+/g, '');
      if (!/^A\d+$/.test(into) || into === id) throw new Error('합칠 안건 번호를 적어 주세요 (예: A3)');
      return withLock_(function () {
        var f = findRow_(TAB.ISSUE, id, 10), g = findRow_(TAB.ISSUE, into, 10);
        if (!f) throw new Error(id + ' 안건이 없어요');
        if (!g || str_(g.v[5]) !== '공개') throw new Error(into + '는 공개된 안건이 아니에요');
        if (isTestRow_(g.v, TAB.ISSUE) && !isTestRow_(f.v, TAB.ISSUE)) throw new Error('진짜 제안을 테스트 안건에 합칠 수 없어요');
        f.s.getRange(f.row, 6).setValue('비공개');
        g.s.getRange(g.row, 7).setValue((Number(g.v[6]) || 0) + (Number(f.v[6]) || 0));
        sheet_(TAB.HIST).appendRow([into, today_(), lastStage_(into), '비슷한 제안을 이 안건에 합쳤어요']);
        return true;
      });
    },
    issueStage: function (a) {
      var id = str_(a.id).toUpperCase(), stage = str_(a.stage);
      if (ALL_STAGES.indexOf(stage) < 0) throw new Error('단계를 골라 주세요');
      return withLock_(function () {
        if (!findRow_(TAB.ISSUE, id, 1)) throw new Error(id + ' 안건이 없어요');
        sheet_(TAB.HIST).appendRow([id, today_(), stage, safe_(txt_(a.note, 300))]);
        return true;
      });
    },
    // ----- 실제 앱 화면 그대로 (대의원 모드) -----
    appData: function (a, h) {
      return { d: JSON.parse(data_(false, true)), g: map.grievList(), news: map.rows({ tab: 'news' }), event: map.rows({ tab: 'event' }), tm: tmState_(h) };
    },
    admCode: function () { return admCode_(); },
    admRegen: function () { return withLock_(function () { var n = newAdminCode_(); setAdminCode_(n); return n; }); },   // 대의원 코드 새로 만들기 (모든 세션 끊김)   // 관리 탭 「대의원 코드 보기」 (대의원 세션만)
    commentAdd: function (a) {   // 대의원 이름으로 댓글 (자리 안 씀)
      var issueId = str_(a.issue).toUpperCase(), body = txt_(a.body, 500), parentId = str_(a.parent).toUpperCase();
      if (body.length < 2) throw new Error('댓글을 적어 주세요');
      return withLock_(function () {
        var f = findRow_(TAB.ISSUE, issueId, 6);
        if (!f || str_(f.v[5]) === DELETED) throw new Error(issueId + ' 안건이 없어요');
        var s = sheet_(TAB.COMMENT), n = nextNum_(s, 'C');
        if (parentId) {
          var p = findRow_(TAB.COMMENT, parentId, 7);
          if (!p || str_(p.v[1]).toUpperCase() !== issueId) throw new Error('답글을 달 댓글이 없습니다');
          if (str_(p.v[6])) parentId = str_(p.v[6]).toUpperCase();
        }
        s.appendRow(['C' + n, issueId, today_(), safe_(body), '예', 0, parentId, ADM_NAME, '']);
        return 'C' + n;
      });
    },
    issueShow: function (a) {   // 안건 숨기기(비공개)·다시 보이기(공개)
      var id = str_(a.id).toUpperCase();
      return withLock_(function () {
        var f = findRow_(TAB.ISSUE, id, 6);
        if (!f || str_(f.v[5]) === DELETED) throw new Error(id + ' 안건이 없어요');
        f.s.getRange(f.row, 6).setValue(a.show ? '공개' : '비공개');
        admLog_(a.show ? '다시 보이기' : '숨기기', id);
        return true;
      });
    },
    grievHide: function (a) {
      var num = normNum_(a.num);
      return withLock_(function () {
        var f = findRow_(TAB.GRIEV, num, 13);
        if (!f || str_(f.v[12]) === DELETED) throw new Error(num + ' 글이 없어요');
        f.s.getRange(f.row, 13).setValue(a.hide ? '숨김' : '');
        admLog_(a.hide ? '숨기기' : '숨김 풀기', num);
        return true;
      });
    },
    del: function (a) {   // 지우기: 내용은 비우고 '삭제' 표시와 기록만 남김 (되돌릴 수 없음)
      var kind = str_(a.kind), id = kind === 'griev' ? normNum_(a.id) : str_(a.id).toUpperCase();
      return withLock_(function () {
        if (kind === 'comment') {
          var c = findRow_(TAB.COMMENT, id, 5);
          if (!c || str_(c.v[4]) === DELETED) throw new Error(id + ' 댓글이 없어요');
          c.s.getRange(c.row, 4, 1, 2).setValues([['(지운 댓글)', DELETED]]);
        } else if (kind === 'issue') {
          var i = findRow_(TAB.ISSUE, id, 6);
          if (!i || str_(i.v[5]) === DELETED) throw new Error(id + ' 안건이 없어요');
          i.s.getRange(i.row, 4, 1, 3).setValues([['(지운 안건)', '', DELETED]]);
        } else if (kind === 'griev') {
          var g = findRow_(TAB.GRIEV, id, 13);
          if (!g || str_(g.v[12]) === DELETED) throw new Error(id + ' 글이 없어요');
          g.s.getRange(g.row, 5, 1, 2).setValues([['(지운 글)', '']]);
          g.s.getRange(g.row, 13).setValue(DELETED);
        } else throw new Error('잘못된 요청입니다');
        admLog_('지우기', id);
        return true;
      });
    },
    // ----- 댓글 -----
    commentList: function () {
      return rowsPad_(TAB.COMMENT, 9).filter(function (r) { return str_(r[0]) && str_(r[4]) !== DELETED; }).map(function (r) {
        var rep = Number(r[5]) || 0;
        return { id: str_(r[0]).toUpperCase(), issue: str_(r[1]).toUpperCase(), date: day_(r[2]), body: str_(r[3]),
          hidden: str_(r[4]) === '숨김' || rep >= HIDE_REPORTS, manual: str_(r[4]) === '숨김', reports: rep, parent: str_(r[6]).toUpperCase(), test: isTestRow_(r, TAB.COMMENT) };
      }).reverse().slice(0, 400);
    },
    commentShow: function (a) {
      var id = str_(a.id).toUpperCase();
      return withLock_(function () {
        var f = findRow_(TAB.COMMENT, id, 6);
        if (!f) throw new Error(id + ' 댓글이 없어요');
        if (str_(f.v[4]) === DELETED) throw new Error('지운 댓글이에요');
        if (a.show) f.s.getRange(f.row, 5, 1, 2).setValues([['예', 0]]);   // 다시 보이기: 신고 수도 0으로
        else f.s.getRange(f.row, 5).setValue('숨김');
        return true;
      });
    },
    // ----- 자리·차단·입장 코드 -----
    blocks: function () { return blockList_().map(function (b) { return { by: b.by, d: b.d }; }); },
    block: function (a) { return withLock_(function () { return blockByRow_(a.num); }); },
    unblock: function (a) { return withLock_(function () { return unblock_(a.num); }); },
    gateChange: function (a) {
      var code = normGate_(a.code);
      if (code.length < 4 || code.length > 12 || !/^[A-Z0-9]+$/.test(code)) throw new Error('입장 코드는 영문·숫자 4~12자로 적어 주세요');
      if (code === gateCode_()) throw new Error('지금과 같은 코드예요');
      if (code === testCode_()) throw new Error('대표 테스트 코드와 같은 코드는 쓸 수 없어요');
      withLock_(function () { sheet_(TAB.SETTINGS).getRange(CELL.GATE).setValue(code); _set = null; });
      clearSeats_(function () { return false; }); waitClear_();
      return code;
    },
    seatsIdle: function (a) {
      var days = SEAT_MANUAL.indexOf(Number(a && a.days)) >= 0 ? Number(a.days) : LIMIT.seatIdleDays;
      var t = todayDate_().getTime() - days * 864e5, before = rows_(TAB.SEATS, 3).filter(function (r) { return str_(r[0]); }).length;
      clearSeats_(function (r) { return r[2] instanceof Date && r[2].getTime() >= t; });
      return before - rows_(TAB.SEATS, 3).filter(function (r) { return str_(r[0]); }).length;
    },
    // 자리별 마지막 사용 주 (번호와 날짜만. 번호는 자리 지문 순서라 누구인지와 상관없음)
    seatList: function () {
      return rows_(TAB.SEATS, 3).filter(function (r) { return str_(r[0]); }).map(function (r, i) {
        return { n: i + 1, last: r[2] instanceof Date ? Utilities.formatDate(r[2], TZ, 'yyyy-MM-dd') : '' };
      });
    },
    pushSub: function (a) { return pushStore_(a.ep, 0); },
    pushUnsub: function (a) { return pushDrop_(a.ep); },
    waitList: function () { return waitList_(); },
    waitOk: function (a) { return waitOk_(a.l); },
    waitNo: function (a) { return waitNo_(a.l); },
    seatAuto: function (a) {
      var d = Number(a && a.days);
      if (SEAT_AUTO.indexOf(d) < 0) throw new Error('60·90·180일이나 끔 중에서 골라 주세요');
      PropertiesService.getScriptProperties().setProperty('seatIdleDays', String(d));
      return d;
    },
    seatsAll: function () { var n = rows_(TAB.SEATS, 3).filter(function (r) { return str_(r[0]); }).length; clearSeats_(function () { return false; }); waitClear_(); return n; },
    // ----- 소식·일정·대의원대회 -----
    rows: function (a) {
      var spec = ADM_TABS[a.tab];
      if (!spec) throw new Error('잘못된 요청입니다');
      return rowsPad_(TAB[spec.tab], spec.cols).map(function (v, i) { var o = admRowVals_(spec, v); o.row = i + 2; o.check = admChk_(spec, o); return o; })
        .filter(function (o) { return o[spec.need] || o.id; }).reverse();
    },
    rowSave: function (a) {
      var spec = ADM_TABS[a.tab], v = a.v && typeof a.v === 'object' ? a.v : {};
      if (!spec) throw new Error('잘못된 요청입니다');
      if (!str_(v[spec.need])) throw new Error('제목을 적어 주세요');
      var row0 = Number(a.row) || 0, old0 = null;
      if (row0) { var s0 = sheet_(TAB[spec.tab]); if (row0 >= 2 && row0 <= s0.getLastRow()) old0 = admRowVals_(spec, s0.getRange(row0, 1, 1, spec.cols).getValues()[0]); }
      // 날짜: 달력에서 고른 2026-03-05 형식으로 저장. 예전에 글자로 적은 값(2026.3.5, 3월 5일 등)도 읽어서 바꾸고,
      // 읽을 수 없는 예전 값은 그대로 둘 때만 남겨요.
      ['date', 'end'].forEach(function (k) {
        var raw = str_(v[k]); if (!raw) return;
        var d = normDate_(raw);
        if (d) v[k] = d;
        else if (!(old0 && str_(old0[k]) === raw)) throw new Error('날짜를 달력에서 골라 주세요');
      });
      if (a.tab === 'event' && !str_(v.date)) throw new Error('시작일을 골라 주세요');
      if (str_(v.end) && /^\d{4}-/.test(str_(v.date)) && /^\d{4}-/.test(str_(v.end)) && str_(v.end) < str_(v.date)) throw new Error('끝나는 날이 시작일보다 앞이에요');
      if (a.tab === 'meet' && str_(v.issue) && !/^A\d+$/i.test(str_(v.issue))) throw new Error('연결 안건은 A번호로 적어 주세요');
      var pop = (a.tab === 'news' || a.tab === 'event') && Object.prototype.hasOwnProperty.call(v, 'popFrom') ? popVals_(v.popFrom, v.popTo) : null;   // 새 앱만 보냄
      return withLock_(function () {
        var s = sheet_(TAB[spec.tab]), n = spec.tab === 'MEET' ? spec.cols : 6;   // 소식·일정의 G열(원본 링크)은 건드리지 않음
        ensureCols_(s, spec.cols);
        if (a.tab === 'meet' && !str_(v.id)) v.id = 'M' + nextNum_(s, 'M');
        if (a.tab === 'news' && !str_(v.date)) v.date = today_();
        var vals = spec.keys.slice(0, n).map(function (k) {
          var x = txt_(v[k], k === 'body' || k === 'desc' ? 2000 : 300);
          if (k === 'show') x = SHOW_STATES.indexOf(x) >= 0 ? x : '공개';
          if (k === 'pin') x = x === '예' ? '예' : '';
          if (k === 'issue') x = x.toUpperCase();
          return safe_(x);
        });
        var row = Number(a.row) || 0;
        if (row) {
          if (row < 2 || row > s.getLastRow()) throw new Error('그 줄이 없어요. 새로고침해 주세요');
          var cur = admRowVals_(spec, s.getRange(row, 1, 1, spec.cols).getValues()[0]);
          if (admChk_(spec, cur) !== str_(a.check)) throw new Error('그 사이에 시트가 바뀌었어요. 새로고침해 주세요');
          s.getRange(row, 1, 1, n).setValues([vals]);
        } else { s.appendRow(vals); row = s.getLastRow(); }
        if (pop) { popHead_(s); s.getRange(row, POP.col, 1, 2).setValues([pop]); }
        return true;
      });
    },
    rowDel: function (a) {
      var spec = ADM_TABS[a.tab];
      if (!spec) throw new Error('잘못된 요청입니다');
      return withLock_(function () {
        var s = sheet_(TAB[spec.tab]), row = Number(a.row) || 0;
        if (row < 2 || row > s.getLastRow()) throw new Error('그 줄이 없어요. 새로고침해 주세요');
        var cur = admRowVals_(spec, s.getRange(row, 1, 1, spec.cols).getValues()[0]);
        if (admChk_(spec, cur) !== str_(a.check)) throw new Error('그 사이에 시트가 바뀌었어요. 새로고침해 주세요');
        delRow_(s, row);
        return true;
      });
    },
    // ----- 공지 사진 읽기 (Gemini 무료 한도 안에서만) -----
    noticeRead: function (a) {
      var key = geminiKey_();
      if (!key) throw new Error('Gemini 키가 없어요. 사용법 탭의 공지 사진 읽기를 먼저 해 주세요');
      var mime = str_(a.mime), data = str_(a.data);
      if (NOTICE_TYPES.indexOf(mime) < 0) throw new Error('사진(JPG·PNG·WEBP·HEIC)이나 PDF만 읽을 수 있어요');
      if (!data || data.length > ADM.uploadMax || !/^[A-Za-z0-9+/=]+$/.test(data)) throw new Error('파일이 너무 크거나 깨졌어요 (5MB까지)');
      throttle_('adm_gem', ADM.geminiPer10m);
      var p = admProps_(), dk = 'gemDay_' + today_(), used = Number(p.getProperty(dk) || 0);
      if (used >= ADM.geminiPerDay) throw new Error('오늘은 사진 읽기를 많이 했어요. 내일 다시 해 주세요 (무료 한도 보호)');
      p.setProperty(dk, String(used + 1));
      var blob = Utilities.newBlob(Utilities.base64Decode(data), mime, 'notice');
      var r = askGemini_(key, { getBlob: function () { return blob; } }, mime);
      if (!r.ok) throw new Error(r.why);
      var today = today_();
      return { notices: r.data.notices, events: r.data.events.map(function (e) {
        return { title: e.title, date: noticeDate_(e.date, today), raw: e.date, note: [noticeTime_(e.time), e.place, e.note].filter(function (x) { return str_(x); }).join(' · ') };
      }) };
    },
    noticeAdd: function (a) {
      var ns = Array.isArray(a.notices) ? a.notices.slice(0, 20) : [], es = Array.isArray(a.events) ? a.events.slice(0, 30) : [];
      return withLock_(function () {
        var news = sheet_(TAB.NEWS), ev = sheet_(TAB.EVENT), out = { notices: 0, events: 0 };
        ensureCols_(news, 7); ensureCols_(ev, 7);
        ns.forEach(function (n) { if (!str_(n && n.title)) return; news.appendRow([today_(), safe_(txt_(n.category, 20) || '공지'), safe_(txt_(n.title, 100)), safe_(txt_(n.body, 2000)), '', '공개', '앱에서 사진 읽기']); out.notices++; });
        es.forEach(function (e) { var ed = normDate_(e && e.date); if (!str_(e && e.title) || !ed) return; ev.appendRow([safe_(txt_(e.title, 100)), '', ed, '', safe_(txt_(e.note, 300)), '공개', '앱에서 사진 읽기']); out.events++; });
        return out;
      });
    },
    testClear: function () { return clearTestRows_(); },
    fixWords: function () { return withLock_(fixWords_); }
  };
  return map;
}
// 대의원이 숨기기·지우기를 하면 「관리 기록」 탭에 한 줄 (내용은 안 남김)
function admLog_(what, id) {
  if (_TM) return;   // 테스트 모드에서 한 일은 「관리 기록」에 남기지 않음
  var ss = SpreadsheetApp.getActive(), s = ss.getSheetByName(ADM_LOG);
  if (!s) { s = ss.insertSheet(ADM_LOG); s.appendRow(['때', '한 일', '글 번호']); s.setFrozenRows(1); }
  s.appendRow([today_(), what, id]);   // v20: 날짜만 (시각은 남기지 않음)
}
function 대의원코드보기() {
  var ui = SpreadsheetApp.getUi(), renewed = admSyncIfNeeded_(), c = admCode_();
  if (renewed) ui.alert('「설정」 B12 대의원 코드 칸이 손으로 바뀌어 있어서 새 코드로 바꿨어요.');
  if (!c) return ui.alert('아직 대의원 코드가 없어요. 메뉴 → 대의원 코드 새로 만들기를 눌러 주세요.');
  ui.alert('대의원 코드', fmtAdm_(c) + '\n\n앱 입장 화면이나 홈 맨 아래 「대의원」에 넣으면 대의원 모드로 들어가요 (12시간 유지).\n다른 사람에게 보이지 않게 조심하세요. 샜으면 [대의원 코드 새로 만들기].', ui.ButtonSet.OK);
}
function 대의원코드새로만들기() {
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('대의원 코드를 새로 만들까요?', '지금 대의원 모드로 들어와 있는 모든 휴대폰이 바로 나가져요.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  var c = newAdminCode_();
  withLock_(function () { setAdminCode_(c); });
  ui.alert('새 대의원 코드', fmtAdm_(c) + '\n\n「설정」 B12 칸에도 적어 뒀어요 (아이폰 시트 앱에서도 보여요). 다시 보려면 그 칸이나 메뉴 → 대의원 코드 보기.', ui.ButtonSet.OK);
}


// ==============================================================
//  자리 대기 (자리가 다 찼을 때) - 대의원이 승인하면 그 휴대폰이 들어옵니다
// ==============================================================
// 자리 수는 선거구 인원수 그대로. 다 찼는데 오래 안 쓴 자리도 없으면, 입장 코드가 맞는 새 휴대폰을 거절하지 않고 '대기'로 둡니다.
// 대기에는 자리 지문(해시)과 그 주 월요일 날짜, 짧은 무작위 이름표(대의원 화면용)만 남깁니다. 누구인지는 알 수 없습니다.
// 대기는 최대 WAIT.max건, WAIT.days일이 지나면 사라집니다. 거절한 휴대폰은 WAIT.days일 동안 다시 대기를 걸 수 없습니다.
var WAIT = { max: 10, days: 7, warn: 3 };
function waitGet_(name) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(name) || '[]'); } catch (e) { return []; } }
function waitPut_(name, list) { PropertiesService.getScriptProperties().setProperty(name, JSON.stringify(list)); }
function waitLive_(name) {   // 기한 지난 것은 빼고 돌려줌 (바뀌었으면 저장)
  var t = today_(), l = waitGet_(name), k = l.filter(function (x) { return x && x.x && x.x >= t; });
  if (k.length !== l.length) waitPut_(name, k);
  return k;
}
function waitAdd_(token) {   // 자리 잠금(withLock_) 안에서만 부름. 항상 오류를 던져 앱에 상태를 알림
  if (waitLive_('seatRej').some(function (x) { return x.h === token; })) throw new Error('WAIT_NO');
  var l = waitLive_('seatWait');
  if (l.some(function (x) { return x.h === token; })) throw new Error('WAIT');
  if (l.length >= WAIT.max) throw new Error('FULL');
  var lab = '', have = l.map(function (x) { return x.l; });
  for (var i = 0; i < 5 && (!lab || have.indexOf(lab) >= 0); i++) lab = code_().replace('-', '').slice(0, 4);
  l.push({ h: token, w: weekOf_(today_()), l: lab, x: addDays_(today_(), WAIT.days) });
  waitPut_('seatWait', l);
  throw new Error('WAIT');
}
function waitDrop_(token) { var l = waitGet_('seatWait'), k = l.filter(function (x) { return x.h !== token; }); if (k.length !== l.length) waitPut_('seatWait', k); }
function waitClear_() { waitPut_('seatWait', []); waitPut_('seatRej', []); }
function waitList_() { return waitLive_('seatWait').map(function (x) { return { l: x.l, week: x.w }; }); }
// 승인: 빈 자리가 있으면 그 자리로, 없으면 가장 오래 안 쓴 자리를 넘겨줌 (자리 수는 그대로)
function waitOk_(lab) {
  return withLock_(function () {
    var l = waitLive_('seatWait'), it = l.filter(function (x) { return x.l === str_(lab).toUpperCase(); })[0];
    if (!it) throw new Error('그 대기는 이미 처리됐거나 기한이 지났어요. 새로고침해 주세요');
    var s = sheet_(TAB.SEATS), last = s.getLastRow(), rows = last >= 2 ? s.getRange(2, 1, last - 1, 3).getValues() : [];
    var have = rows.map(function (r) { return str_(r[0]); }).filter(String), d = weekDate_(), moved = false;
    if (have.indexOf(it.h) < 0) {
      if (have.length < cap_() || !cap_()) { s.appendRow([it.h, d, d]); hideOrder_(s); }
      else {
        var old = -1, oldT = Infinity;
        rows.forEach(function (r, i) { if (!str_(r[0])) return; var t = r[2] instanceof Date ? r[2].getTime() : 0; if (t < oldT) { oldT = t; old = i; } });
        s.getRange(old + 2, 1, 1, 3).setValues([[it.h, d, d]]); moved = true;
      }
    }
    waitPut_('seatWait', l.filter(function (x) { return x !== it; }));
    CacheService.getScriptCache().remove('seats');
    return { moved: moved };
  });
}
function waitNo_(lab) {
  return withLock_(function () {
    var l = waitLive_('seatWait'), it = l.filter(function (x) { return x.l === str_(lab).toUpperCase(); })[0];
    if (!it) throw new Error('그 대기는 이미 처리됐거나 기한이 지났어요. 새로고침해 주세요');
    waitPut_('seatWait', l.filter(function (x) { return x !== it; }));
    var r = waitLive_('seatRej'); r.push({ h: it.h, x: addDays_(today_(), WAIT.days) }); waitPut_('seatRej', r.slice(-50));
    return true;
  });
}
// 대기 중인 휴대폰이 승인됐는지 가볍게 확인 (자리가 있으면 true, 아니면 WAIT/WAIT_NO/FULL 오류)
function seatCheck(key) { gate_(key); return true; }

// ==============================================================
//  새 소식 알림 (홈 화면에 추가한 휴대폰, 무료 Web Push)
// ==============================================================
// - 돈이 드는 서비스는 쓰지 않습니다. 구글·애플·모질라의 무료 푸시 창구로 '내용 없는 신호'만 보내고,
//   휴대폰이 「소통창구에 새 소식이 올라왔어요」라는 같은 문구만 띄웁니다. 글 내용은 보내지 않습니다.
// - 받는 휴대폰 주소(푸시 주소)는 스크립트 속성에 따로 보관하고, 자리 지문과 연결하지 않습니다.
// - VAPID 서명 열쇠는 처음 필요할 때 이 서버가 스스로 만들어 스크립트 속성에만 둡니다 (저장소·시트에 없음).
// - 대의원이 앱에서 소식이나 안건을 새로 공개하면(시트에서 직접 공개로 바꿔도 다음 요청 때) 한 번 보냅니다.
var PUSH = { perDay: 30, sub: 'https://talkbox-app.github.io/talkbox/', ttl: 86400 };
var PUSH_ACTS = { rowSave: 1, noticeAdd: 1, issueSave: 1, issueShow: 1, grievToIssue: 1, mealUpload: 1, prodUpload: 1 };   // v28: 식사메뉴·주간생산계획도 알림
var PUSH_HOST = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]*\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com|android\.googleapis\.com)\/[A-Za-z0-9_\-:\/.%=+~]+$/;
function pushOk_(ep) { return ep.length <= 900 && PUSH_HOST.test(ep); }
function pushAud_(ep) { return /^(https:\/\/[^\/]+)/.exec(ep)[1]; }
function pushKey() { return vapid_().pub; }
function pushSub(key, ep) {
  gate_(key);
  throttle_('rate_push', 600);
  return pushStore_(ep, isTest_(key) ? 1 : 0);
}
// 알림 주소 저장 (자리와 연결하지 않음). 조합원은 pushSub, 대의원 모드는 admin 'pushSub'로 들어와요
function pushStore_(ep, t) {
  ep = str_(ep);
  if (!pushOk_(ep)) throw new Error('이 휴대폰은 알림을 받을 수 없어요');
  var p = PropertiesService.getScriptProperties(), k = 'psub_' + sha256_('push:' + ep).slice(0, 20), all = p.getProperties();
  var n = Object.keys(all).filter(function (x) { return x.indexOf('psub_') === 0; }).length;
  if (!all[k] && n >= Math.max(200, cap_() * 5)) throw new Error('알림 받는 휴대폰이 너무 많아요. 대의원에게 알려 주세요');
  p.setProperty(k, JSON.stringify({ e: ep, w: weekOf_(today_()), d: today_(), t: t ? 1 : 0 }));   // v20: d = 마지막 등록 날(날짜만), 90일 지나면 지움
  return true;
}
function pushDrop_(ep) {
  ep = str_(ep);
  if (!pushOk_(ep)) return false;
  PropertiesService.getScriptProperties().deleteProperty('psub_' + sha256_('push:' + ep).slice(0, 20));
  return true;
}
function pushUnsub(key, ep) {
  throttle_('rate_push', 600);
  ep = str_(ep);
  if (!pushOk_(ep)) return false;
  PropertiesService.getScriptProperties().deleteProperty('psub_' + sha256_('push:' + ep).slice(0, 20));
  return true;
}
function pushSubs_(onlyTest) {
  var all = PropertiesService.getScriptProperties().getProperties(), out = [];
  Object.keys(all).forEach(function (k) { if (k.indexOf('psub_') !== 0) return; try { var o = JSON.parse(all[k]); o.k = k; if (!onlyTest || o.t) out.push(o); } catch (e) {} });
  return out;
}
function pushCount_() { return pushSubs_(false).filter(function (o) { return !o.t; }).length; }
// 지금 공개된 소식 수와 공개 안건 번호 (테스트 줄 제외). v28: 공개 일정·식사메뉴·주간생산계획 수도 함께 (종류 구분용)
function pushNow_() {
  var n = rowsPad_(TAB.NEWS, 6).filter(function (r) { return str_(r[2]) && !pending_(r[5]); }).length;
  var i = rowsT_(TAB.ISSUE, 8, false).filter(function (r) { return str_(r[0]) && str_(r[3]) && str_(r[5]) === '공개'; }).map(function (r) { return str_(r[0]).toUpperCase(); });
  var out = { n: n, i: i.slice(-400) };
  try {   // 탭이 아직 없어도 소식·안건 알림은 그대로
    var ss = SpreadsheetApp.getActive(), es = ss.getSheetByName(TAB.EVENT);
    out.e = es && es.getLastRow() >= 2 ? es.getRange(2, 1, es.getLastRow() - 1, 6).getValues().filter(function (r) { return str_(r[0]) && !pending_(r[5]); }).length : 0;
    out.m = mealRows_().filter(function (x) { return x.state === MEAL.on; }).length;
    out.p = prodRows_().filter(function (x) { return x.state === PROD.on; }).length;
  } catch (e) {}
  return out;
}
// v28: 알림 종류 코드 (내용·시각은 저장하지 않음)
var PUSH_KINDS = ['news', 'issue', 'prod', 'meal', 'event'];
function pushKind() {
  var k = '';
  try { k = str_(PropertiesService.getScriptProperties().getProperty('pushLastKind')); } catch (e) {}
  return { kind: PUSH_KINDS.indexOf(k) >= 0 ? k : '' };
}
function pushCheck_() {
  var p = PropertiesService.getScriptProperties(), now = pushNow_(), raw = p.getProperty('pushSeen');
  if (raw === JSON.stringify(now)) return null;
  var kind = withLock_(function () {
    var old = null; try { old = JSON.parse(p.getProperty('pushSeen') || 'null'); } catch (e) {}
    p.setProperty('pushSeen', JSON.stringify(now));
    if (!old || !Array.isArray(old.i)) return '';   // 처음에는 기준만 잡음
    var k = [];
    if (now.n > old.n) k.push('news');
    if (now.i.some(function (x) { return old.i.indexOf(x) < 0; })) k.push('issue');
    // v28 전에 저장된 기준에는 e·m·p가 없어요. 그때는 기준만 새로 잡고 알리지 않아요 (배포 직후 엉뚱한 알림 방지)
    if (old.e != null && now.e > old.e) k.push('event');
    if (old.m != null && now.m > old.m) k.push('meal');
    if (old.p != null && now.p > old.p) k.push('prod');
    if (!k.length) return '';
    // 한 번에 여러 종류가 공개되면(예: 사진 읽기로 소식+일정) 앞 순서 하나만: 소식 > 안건 > 생산계획 > 메뉴 > 일정
    return ['news', 'issue', 'prod', 'meal', 'event'].filter(function (x) { return k.indexOf(x) >= 0; })[0];
  });
  if (!kind) return null;
  // v28: 일정 여러 개를 하나씩 잇달아 올릴 때(붙여넣기·사진 일정)는 90초 안에 한 번만 알려요. 캐시에만 잠깐 두고 시각은 저장하지 않아요
  try {
    var c = CacheService.getScriptCache();
    if (kind === 'event') {
      if (c.get('pushEvHold')) { p.setProperty('pushLastKind', 'event'); return null; }
      c.put('pushEvHold', '1', 90);
    } else c.remove('pushEvHold');
  } catch (e) {}
  p.setProperty('pushLastKind', kind);   // 종류 코드 한 단어만
  return pushSend_(false);
}
function pushSend_(onlyTest) {
  var p = PropertiesService.getScriptProperties(), subs = pushSubs_(onlyTest);
  if (!subs.length) return { sent: 0, ok: 0 };
  if (!onlyTest) {
    var dk = 'pushDay_' + today_(), used = Number(p.getProperty(dk) || 0);
    if (used >= PUSH.perDay) return { sent: 0, ok: 0, cap: 1 };
    p.setProperty(dk, String(used + 1));
    var yk = 'pushDay_' + addDays_(today_(), -1); if (p.getProperty(yk)) p.deleteProperty(yk);
  }
  var keys = vapid_(), jw = {}, ok = 0, gone = 0;
  var reqs = subs.map(function (o) { var aud = pushAud_(o.e); if (!jw[aud]) jw[aud] = pushJwt_(aud, keys); return pushReq_(o.e, jw[aud], keys.pub); });
  for (var i = 0; i < reqs.length; i += 50) {
    UrlFetchApp.fetchAll(reqs.slice(i, i + 50)).forEach(function (r, j) {
      var c = r.getResponseCode();
      if (c >= 200 && c < 300) ok++;
      else if (c === 404 || c === 410) { p.deleteProperty(subs[i + j].k); gone++; }
    });
  }
  p.setProperty('pushLast', JSON.stringify({ d: today_(), sent: subs.length, ok: ok, gone: gone }));
  return { sent: subs.length, ok: ok, gone: gone };
}
function pushReq_(ep, jwt, pub) {
  return { url: ep, method: 'post', payload: '', contentType: 'application/octet-stream', muteHttpExceptions: true, followRedirects: false,
    headers: { TTL: String(PUSH.ttl), Urgency: 'normal', Topic: 'sotong8news', Authorization: 'vapid t=' + jwt + ', k=' + pub } };
}
// 테스트 코드 전용 점검: 서명이 맞는지 푸시 창구에 가짜 주소로 물어보고, 테스트 모드에서 켠 휴대폰에만 알림을 보냄
function pushProbe(key) {
  if (!isTest_(key)) throw new Error('NEED_CODE');
  throttle_('rate_probe', 30);
  var keys = vapid_(), aud = 'https://fcm.googleapis.com', jwt = pushJwt_(aud, keys);
  var q = pushReq_(aud + '/fcm/send/sotong8-probe-invalid-token', jwt, keys.pub), u = q.url; delete q.url;
  var r = UrlFetchApp.fetch(u, q);
  return { code: r.getResponseCode(), body: String(r.getContentText()).slice(0, 160), pub: keys.pub, jwt: jwt, test: pushSend_(true) };
}

// ---- VAPID (ES256 = P-256 타원곡선 서명). Apps Script에 없어서 직접 계산합니다 ----
var EC_ = null;
function ec_() {
  if (EC_) return EC_;
  var B = BigInt;
  EC_ = { p: B('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff'),
    n: B('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'),
    G: [B('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), B('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5'), B(1)],
    Z: B(0), O: B(1), T: B(2), H: B(3), F: B(4), E: B(8) };
  return EC_;
}
function ecMod_(a, m) { var r = a % m; return r < ec_().Z ? r + m : r; }
function ecInv_(a, m) {
  var c = ec_(), lm = c.O, hm = c.Z, low = ecMod_(a, m), high = m;
  while (low > c.O) { var r = high / low, nm = hm - lm * r, nw = high - low * r; hm = lm; high = low; lm = nm; low = nw; }
  return ecMod_(lm, m);
}
function ecDbl_(P) {
  var c = ec_(), p = c.p; if (!P || P[1] === c.Z) return null;
  var X = P[0], Y = P[1], Zz = P[2], d = Zz * Zz % p, g = Y * Y % p, b = X * g % p;
  var al = c.H * ecMod_(X - d, p) % p * ((X + d) % p) % p;
  var X3 = ecMod_(al * al - c.E * b, p), Z3 = ecMod_((Y + Zz) * (Y + Zz) - g - d, p), Y3 = ecMod_(al * ecMod_(c.F * b - X3, p) - c.E * (g * g % p), p);
  return [X3, Y3, Z3];
}
function ecAdd_(P, Q) {
  var c = ec_(), p = c.p; if (!P) return Q; if (!Q) return P;
  var z1 = P[2] * P[2] % p, z2 = Q[2] * Q[2] % p, u1 = P[0] * z2 % p, u2 = Q[0] * z1 % p;
  var s1 = P[1] * Q[2] % p * z2 % p, s2 = Q[1] * P[2] % p * z1 % p, h = ecMod_(u2 - u1, p), r = ecMod_(s2 - s1, p);
  if (h === c.Z) return r === c.Z ? ecDbl_(P) : null;
  var hh = h * h % p, hhh = h * hh % p, v = u1 * hh % p;
  var X3 = ecMod_(r * r - hhh - c.T * v, p), Y3 = ecMod_(r * ecMod_(v - X3, p) - s1 * hhh, p), Z3 = P[2] * Q[2] % p * h % p;
  return [X3, Y3, Z3];
}
function ecMul_(k, P) { var R = null, bits = k.toString(2); for (var i = 0; i < bits.length; i++) { R = ecDbl_(R); if (bits.charAt(i) === '1') R = ecAdd_(R, P); } return R; }
function ecAff_(P) { var p = ec_().p, zi = ecInv_(P[2], p), z2 = zi * zi % p; return [P[0] * z2 % p, P[1] * z2 % p * zi % p]; }
function ecHex_(x) { var h = x.toString(16); while (h.length < 64) h = '0' + h; return h; }
function ecRand_() {   // 1..n-1 무작위 (자바 SecureRandom 기반 UUID 여러 개를 SHA-256으로 섞음)
  var c = ec_(), x = c.Z;
  while (x === c.Z) x = ecMod_(BigInt('0x' + sha256_(Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid())), c.n - c.O) + c.O;
  return x;
}
function hexBytes_(h) { var o = []; for (var i = 0; i < h.length; i += 2) o.push(parseInt(h.substr(i, 2), 16)); return o; }
function b64u_(bytes) {
  var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', o = '';
  for (var i = 0; i < bytes.length; i += 3) {
    var a = bytes[i] & 255, b = i + 1 < bytes.length ? bytes[i + 1] & 255 : -1, d = i + 2 < bytes.length ? bytes[i + 2] & 255 : -1;
    o += A.charAt(a >> 2) + A.charAt(((a & 3) << 4) | (b < 0 ? 0 : b >> 4));
    if (b >= 0) o += A.charAt(((b & 15) << 2) | (d < 0 ? 0 : d >> 6));
    if (d >= 0) o += A.charAt(d & 63);
  }
  return o;
}
function b64uStr_(s) { var o = []; for (var i = 0; i < s.length; i++) o.push(s.charCodeAt(i) & 255); return b64u_(o); }
function vapid_() {
  var p = PropertiesService.getScriptProperties(), d = p.getProperty('vapidD'), pub = p.getProperty('vapidP');
  if (d && pub) return { d: d, pub: pub };
  return withLock_(function () {
    d = p.getProperty('vapidD'); pub = p.getProperty('vapidP');
    if (d && pub) return { d: d, pub: pub };
    var k = ecRand_(), Q = ecAff_(ecMul_(k, ec_().G));
    d = ecHex_(k); pub = b64u_([4].concat(hexBytes_(ecHex_(Q[0]) + ecHex_(Q[1]))));
    p.setProperty('vapidD', d); p.setProperty('vapidP', pub);
    return { d: d, pub: pub };
  });
}
function ecSign_(msg, dHex) {
  var c = ec_(), e = BigInt('0x' + sha256_(msg)), d = BigInt('0x' + dHex), r = c.Z, s = c.Z;
  while (r === c.Z || s === c.Z) {
    var k = ecRand_(), R = ecAff_(ecMul_(k, c.G));
    r = R[0] % c.n; s = ecInv_(k, c.n) * ((e + r * d) % c.n) % c.n;
  }
  return hexBytes_(ecHex_(r) + ecHex_(s));
}
function pushJwt_(aud, keys) {
  var ck = 'vjwt_' + sha256_(aud + keys.pub).slice(0, 16), c = CacheService.getScriptCache(), hit = c.get(ck);
  if (hit) return hit;
  var head = b64uStr_(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  var body = b64uStr_(JSON.stringify({ aud: aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: PUSH.sub }));
  var jwt = head + '.' + body + '.' + b64u_(ecSign_(head + '.' + body, keys.d));
  try { c.put(ck, jwt, SIX_HOURS); } catch (e) {}
  return jwt;
}

// 권한 점검용 (편집기에서 실행): 외부 요청 권한 동의 창을 띄우고, 응답 코드만 로그에 남김 (v20: 계정 이메일은 남기지 않음)
function authProbe() {
  var r = UrlFetchApp.fetch('https://www.google.com', { muteHttpExceptions: true });
  Logger.log('code=' + r.getResponseCode());   // v20: 계정 이메일은 로그에 남기지 않음
}

// ==============================================================
//  대의원 테스트 모드 (v19)
// ==============================================================
// 대의원이 관리 탭 「한눈에」에서 켜면, 그 대의원 세션이 바꾸는 모든 것이 「테스트_」로 시작하는 숨김 탭에만 들어가요.
// 진짜 장부(고충·안건·처리기록·댓글·소식·일정·대의원대회)는 열지도 쓰지도 않아요. 알림도 안 가고, 조합원 화면·합계도 그대로예요.
// 60분이 지나거나, 나가기를 누르거나, 대의원 코드가 바뀌면 꺼져요. 저장하는 것은 세션 표의 해시와 끝나는 시각뿐이에요(휴대폰 정보 없음).
var TM = { prefix: '테스트_', minutes: 60, keys: ['GRIEV', 'ISSUE', 'HIST', 'COMMENT', 'NEWS', 'EVENT', 'MEET', 'MEAL', 'PROD'] };
// 테스트 모드에서 막는 일: 진짜 설정·자리·차단·대의원 코드를 바꾸는 것 (테스트 탭으로 보낼 수 없는 것)
var TM_BLOCK = { gateChange: 1, seatsIdle: 1, seatsAll: 1, seatAuto: 1, admRegen: 1, block: 1, unblock: 1, waitOk: 1, waitNo: 1, testClear: 1, fixWords: 1 };
// 화면이 아는 테스트 모드 상태(_tm)와 달라도 되는 일 (읽기·상태 맞추기)
var TM_FREE = { testModeGet: 1, testModeSet: 1, appData: 1, stats: 1, logout: 1, pushSub: 1, pushUnsub: 1, admCode: 1 };
var TM_ACTS = { testModeGet: 1, testModeSet: 1, testDataClear: 1, testSeed: 1 };
var TM_NO = '테스트 모드에서는 할 수 없어요';
var _TM = false;   // 이번 요청이 테스트 모드인지 (doPost가 매번 false로 시작)
function tmReal_() { return TM.keys.map(function (k) { return TAB[k]; }); }
// 허용 목록: 「테스트_」 + 진짜 장부 7개 탭 이름만 테스트 탭으로 인정
function tmAllowed_(name) { name = str_(name); return name.indexOf(TM.prefix) === 0 && tmReal_().indexOf(name.slice(TM.prefix.length)) >= 0; }
function tmName_(name) { return tmReal_().indexOf(name) >= 0 ? TM.prefix + name : name; }
function tmMake_(name) {
  if (!tmAllowed_(name)) throw new Error('테스트 탭 이름이 아니에요');
  var ss = SpreadsheetApp.getActive(), s = ss.getSheetByName(name);
  if (s) return s;
  s = ss.insertSheet(name);
  var real = ss.getSheetByName(name.slice(TM.prefix.length));   // 머리글(1행)만 복사
  if (real) {
    var lc = real.getLastColumn ? real.getLastColumn() : real.getMaxColumns();
    if (lc > 0) s.getRange(1, 1, 1, lc).setValues(real.getRange(1, 1, 1, lc).getValues());
  }
  try { s.setFrozenRows(1); } catch (e) {}
  try { s.hideSheet(); } catch (e) {}
  return s;
}
function tmEnsureAll_() { tmReal_().forEach(function (n) { tmMake_(TM.prefix + n); }); }
function tmList_() { try { return JSON.parse(admProps_().getProperty('admTM') || '[]'); } catch (e) { return []; } }
function tmLeft_(h) {
  var now = Date.now(), it = tmList_().filter(function (x) { return x && x.h === h && x.x > now; })[0];
  return it ? Math.ceil((it.x - now) / 1000) : 0;
}
function tmState_(h) { var left = tmLeft_(h); return { on: left > 0, left: left, minutes: TM.minutes }; }
function tmSet_(h, on) {
  return withLock_(function () {
    var now = Date.now(), l = tmList_().filter(function (x) { return x && x.x > now && x.h !== h; });
    if (on) l.push({ h: h, x: now + TM.minutes * 60000 });
    if (l.length) admProps_().setProperty('admTM', JSON.stringify(l)); else admProps_().deleteProperty('admTM');
    return l.length;
  });
}
// 진짜 장부 7개 탭 전체의 지문(해시). 테스트 기록을 비우기 전과 뒤가 같아야 해요.
function tmRealHash_() {
  var ss = SpreadsheetApp.getActive();
  return sha256_(JSON.stringify(tmReal_().map(function (n) {
    var s = ss.getSheetByName(n);
    if (!s) return [n, null];
    var last = s.getLastRow(), mc = s.getMaxColumns();
    return [n, last >= 1 && mc >= 1 ? s.getRange(1, 1, last, mc).getValues().map(function (r) {
      return r.map(function (v) { return v instanceof Date ? v.getTime() : v; });
    }) : []];
  })));
}
// 「테스트_」 탭만 비워요 (머리글은 남김). 허용 목록 밖의 탭은 열지 않고, 진짜 장부 지문이 달라지면 멈춰요.
function tmClear_() {
  return withLock_(function () {
    var ss = SpreadsheetApp.getActive(), before = tmRealHash_(), out = { total: 0, tabs: 0, realSame: true };
    tmReal_().forEach(function (real) {
      var name = TM.prefix + real;
      if (!tmAllowed_(name) || name === real) throw new Error('테스트 탭이 아니어서 멈췄어요');
      var s = ss.getSheetByName(name);
      if (!s) return;
      if (s.getName && s.getName() !== name) throw new Error('테스트 탭이 아니어서 멈췄어요');
      var last = s.getLastRow(), mc = s.getMaxColumns();
      if (last >= 2) {
        out.total += s.getRange(2, 1, last - 1, 1).getValues().filter(function (r) { return str_(r[0]); }).length;
        s.getRange(2, 1, last - 1, mc).clearContent();
      }
      out.tabs++;
    });
    if (tmRealHash_() !== before) throw new Error('진짜 장부가 바뀐 것 같아 멈췄어요. 대표에게 알려 주세요');
    return out;
  });
}
// 시험용 고충 1건·공개 안건 1건을 테스트 탭에 넣어요 (대의원 모드에서는 고충을 보낼 수 없어서)
function tmSeed_() {
  if (!_TM) throw new Error('테스트 모드에서만 쓸 수 있어요');
  return withLock_(function () {
    var g = sheet_(TAB.GRIEV), i = sheet_(TAB.ISSUE);
    [g, i].forEach(function (s) { if (s.getName && !tmAllowed_(s.getName())) throw new Error('테스트 탭이 아니어서 멈췄어요'); });
    var gn = 'G' + nextNum_(g, 'G'), an = 'A' + nextNum_(i, 'A');
    g.appendRow([gn, weekOf_(today_()) + ' 주', '고충', '안전', '[시험] 휴게실 냉방이 약해요', '테스트 모드에서 넣은 시험용 고충이에요. 진짜 장부에는 없어요.', code_(), '접수', '', '', '', '', '']);
    i.appendRow([an, today_(), '근무환경', '[시험] 주차장 조명을 밝혀 주세요', '테스트 모드에서 넣은 시험용 안건이에요.', '공개', 0, '대의원', '', '']);
    return { griev: gn, issue: an };
  });
}

// ==============================================================
//  MEAL-BEGIN v19.2 팝업 공지 + 식사메뉴
// ==============================================================
// ■ 팝업 공지: 소식·일정 탭 H열(팝업 시작)·I열(팝업 끝). 둘 다 바른 날짜일 때만 앱이 그 기간에 팝업으로 띄워요.
//   예전 앱 버전은 이 열을 모르고, 저장할 때도 A~F열만 써서 팝업 기간은 그대로 남아요.
//   봤는지·「오늘 그만 보기」는 휴대폰에만 저장돼요(서버로 안 옴).
// ■ 식사메뉴: 대의원이 앱에서 A4 메뉴표 사진을 올리면(앱이 줄이고 JPG로 바꿈) 시트와 같은 드라이브 폴더 안
//   「소통창구_식사메뉴」 폴더에 저장하고, 숨김 탭 「식사메뉴」에 기간·파일 번호·올린 날(날짜만)을 적어요.
//   사진은 공개 링크로 공유하지 않아요. 앱이 입장 코드로 들어온 휴대폰에만 서버가 직접 사진 내용을 보내 줘요.
//   내리거나 바꾸면 예전 사진은 드라이브 휴지통으로만 가요(30일 안에 드라이브에서 되살릴 수 있어요).
//   테스트 모드에서는 「테스트_식사메뉴」 탭과 「소통창구_식사메뉴_테스트」 폴더만 써요.
var POP = { col: 8, head: ['팝업 시작', '팝업 끝'], maxDays: 92 };
var MEAL = { folder: '소통창구_식사메뉴', testFolder: '소통창구_식사메뉴_테스트', prefix: '식사메뉴_', cols: 7, keep: 12, maxDays: 62, per10m: 30, img10m: 3000,
  head: ['시작일', '끝나는 날', '파일 번호 (드라이브)', '올린 날', '상태', '크기', '파일 이름'], on: '공개', off: '내림' };
function dDiff_(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
function popVals_(f, t) {
  f = str_(f); t = str_(t);
  if (!f && !t) return ['', ''];
  var a = normDate_(f), b = normDate_(t);
  if (!a || !b) throw new Error('팝업 기간을 달력에서 골라 주세요');
  if (b < a) throw new Error('팝업 끝나는 날이 시작일보다 앞이에요');
  if (dDiff_(a, b) > POP.maxDays) throw new Error('팝업은 석 달까지만 띄울 수 있어요');
  return [a, b];
}
function popOf_(f, t) {
  var a = f instanceof Date ? day_(f) : normDate_(f), b = t instanceof Date ? day_(t) : normDate_(t);
  return a && b && b >= a ? { from: a, to: b } : null;
}
function popHead_(s) {
  var h = s.getRange(1, POP.col, 1, 2), v = h.getValues()[0];
  if (!str_(v[0]) && !str_(v[1])) h.setValues([POP.head]);
}
function rowsPadAt_(s, row, cols) {
  var v = s.getRange(row, 1, 1, Math.min(cols, s.getMaxColumns())).getValues()[0];
  while (v.length < cols) v.push('');
  return v;
}
// ----- 식사메뉴 -----
function mealKey_(fid) { fid = str_(fid); return fid ? sha256_('meal:' + fid).slice(0, 20) : ''; }
function mealTabName_() { return _TM ? tmName_(TAB.MEAL) : TAB.MEAL; }
function mealSheetRead_() { return SpreadsheetApp.getActive().getSheetByName(mealTabName_()); }   // 읽을 때는 만들지 않음
function mealSheet_() {
  var ss = SpreadsheetApp.getActive(), name = mealTabName_(), s = ss.getSheetByName(name);
  if (!s) {
    if (_TM) s = tmMake_(name);
    else { s = ss.insertSheet(name); try { s.hideSheet(); } catch (e) {} }
  }
  if (!str_(s.getRange(1, 1).getValue())) { s.getRange(1, 1, 1, MEAL.cols).setValues([MEAL.head]); try { s.setFrozenRows(1); } catch (e) {} }
  return s;
}
function mealRows_() {
  var s = mealSheetRead_();
  if (!s) return [];
  var last = s.getLastRow();
  if (last < 2) return [];
  return s.getRange(2, 1, last - 1, MEAL.cols).getValues().map(function (r, i) {
    var at = day_(r[3]);   // v20: 날짜만 (예전 줄에 시각이 있어도 날짜만 돌려줌)
    return { row: i + 2, from: dayN_(r[0]), to: dayN_(r[1]), fid: str_(r[2]), at: at, state: str_(r[4]) || MEAL.on, size: str_(r[5]), name: str_(r[6]) };
  }).filter(function (x) { return x.fid && /^\d{4}-\d{2}-\d{2}$/.test(x.from) && /^\d{4}-\d{2}-\d{2}$/.test(x.to); });
}
function mealSort_(l) { return l.sort(function (a, b) { return a.from < b.from ? 1 : a.from > b.from ? -1 : b.row - a.row; }); }   // v20: 같은 시작일이면 나중에 올린 줄(아래 줄)이 앞. 시각을 쓰지 않음
function mealDims_(size) { var m = /^(\d+)x(\d+)/.exec(str_(size)); return m ? { w: +m[1], h: +m[2] } : { w: 0, h: 0 }; }
// 조합원 응답용: 공개된 것만, 최근 MEAL.keep개 (파일 번호 대신 지문 k만 보냄)
function mealPub_() {
  try {
    return mealSort_(mealRows_().filter(function (x) { return x.state === MEAL.on; })).slice(0, MEAL.keep).map(function (x) {
      var d = mealDims_(x.size);
      return { k: mealKey_(x.fid), from: x.from, to: x.to, at: x.at.slice(0, 10), w: d.w, h: d.h };
    });
  } catch (e) { return []; }
}
function mealList_() {
  return mealSort_(mealRows_()).slice(0, 40).map(function (x) {
    var d = mealDims_(x.size);
    return { row: x.row, k: mealKey_(x.fid), check: mealKey_(x.fid), from: x.from, to: x.to, at: x.at, state: x.state, size: x.size, w: d.w, h: d.h };
  });
}
function mealFolder_() {
  var p = admProps_(), ssId = SpreadsheetApp.getActive().getId(), key = _TM ? 'mealFolderT' : 'mealFolder';
  var saved = str_(p.getProperty(key)).split('|'), f = saved[0] === ssId ? folderById_(saved[1]) : null;   // 시트를 복사했으면 새로 찾음
  if (!f) f = childFolder_(sheetParent_(ssId), _TM ? MEAL.testFolder : MEAL.folder);
  p.setProperty(key, ssId + '|' + f.getId());
  return f;
}
// 지금 모드(진짜/테스트)의 식사메뉴 폴더 안 파일만 휴지통으로 보냄. 다른 파일은 절대 건드리지 않음
function mealTrash_(fid, folder) {
  try {
    var f = DriveApp.getFileById(fid), fo = folder || mealFolder_(), it = f.getParents(), inside = false;
    while (it.hasNext()) if (it.next().getId() === fo.getId()) inside = true;
    if (!inside) return false;
    if (!f.isTrashed()) f.setTrashed(true);
    return true;
  } catch (e) { return false; }
}
function mealFind_(k, onlyOn) {
  k = str_(k);
  if (!/^[0-9a-f]{20}$/.test(k)) return null;
  return mealRows_().filter(function (x) { return mealKey_(x.fid) === k && (!onlyOn || x.state === MEAL.on); })[0] || null;
}
function mealUpload_(a) {
  var from = normDate_(a.from), to = normDate_(a.to);
  if (!from || !to) throw new Error('기간을 달력에서 골라 주세요');
  if (to < from) throw new Error('끝나는 날이 시작일보다 앞이에요');
  if (dDiff_(from, to) > MEAL.maxDays) throw new Error('기간은 두 달까지만 정할 수 있어요');
  var data = str_(a.data);
  if (!data || data.length > ADM.uploadMax || !/^[A-Za-z0-9+/=]+$/.test(data)) throw new Error('사진이 너무 크거나 깨졌어요. 다시 골라 주세요');
  if (data.slice(0, 4) !== '/9j/') throw new Error('앱에서 줄인 JPG 사진만 올릴 수 있어요. 앱을 새로고침한 뒤 다시 해 주세요');
  var w = Math.max(0, Math.min(20000, Math.round(Number(a.w) || 0))), h = Math.max(0, Math.min(20000, Math.round(Number(a.h) || 0)));
  var row0 = Number(a.row) || 0;
  throttle_('adm_meal', MEAL.per10m);
  var folder = mealFolder_(), name = MEAL.prefix + from + '~' + to + '.jpg';
  var file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(data), 'image/jpeg', name)), fid = file.getId(), old = '';
  var out;
  try {
    out = withLock_(function () {
      var s = mealSheet_(), row = row0;
      var vals = [from, to, fid, today_(), MEAL.on, (w && h ? w + 'x' + h + ' · ' : '') + Math.round(data.length * 0.75 / 1024) + 'KB', name];
      if (row) {
        if (row < 2 || row > s.getLastRow()) throw new Error('그 메뉴가 없어요. 새로고침해 주세요');
        var cur = s.getRange(row, 1, 1, MEAL.cols).getValues()[0];
        if (mealKey_(cur[2]) !== str_(a.check)) throw new Error('그 사이에 바뀌었어요. 새로고침해 주세요');
        old = str_(cur[2]);
        s.getRange(row, 1, 1, MEAL.cols).setValues([vals]);
      } else { s.appendRow(vals); row = s.getLastRow(); }
      return { row: row, k: mealKey_(fid), from: from, to: to };
    });
  } catch (e) { try { file.setTrashed(true); } catch (x) {} throw e; }   // 시트에 못 적었으면 방금 올린 사진도 휴지통으로
  if (old && old !== fid) out.oldTrashed = mealTrash_(old, folder);
  return out;
}
function mealOff_(a) {
  var out = withLock_(function () {
    var s = mealSheetRead_(), row = Number(a.row) || 0;
    if (!s || row < 2 || row > s.getLastRow()) throw new Error('그 메뉴가 없어요. 새로고침해 주세요');
    var cur = s.getRange(row, 1, 1, MEAL.cols).getValues()[0];
    if (mealKey_(cur[2]) !== str_(a.check)) throw new Error('그 사이에 바뀌었어요. 새로고침해 주세요');
    s.getRange(row, 5).setValue(MEAL.off);
    return { fid: str_(cur[2]) };
  });
  return { trashed: mealTrash_(out.fid) };
}
function mealImg_(k) {
  throttle_('rate_meal', MEAL.img10m);
  var x = mealFind_(k, true);
  if (!x) throw new Error('MEAL_GONE');
  var f;
  try { f = DriveApp.getFileById(x.fid); } catch (e) { throw new Error('MEAL_GONE'); }
  if (f.isTrashed()) throw new Error('MEAL_GONE');
  var d = mealDims_(x.size);
  return { k: str_(k), mime: 'image/jpeg', data: Utilities.base64Encode(f.getBlob().getBytes()), w: d.w, h: d.h, from: x.from, to: x.to };
}
// 조합원 앱: 입장 코드가 맞는 휴대폰에만 사진 내용을 보내요 (공개 링크 없음)
function mealImg(key, k) { gate_(key); return mealImg_(k); }
// 테스트 기록 비우기 전에: 「테스트_식사메뉴」에 적힌 사진 중 테스트 폴더 안에 있는 것만 휴지통으로
function mealTrashTest_() {
  if (!_TM) return 0;
  var s = SpreadsheetApp.getActive().getSheetByName(tmName_(TAB.MEAL)), n = 0;
  if (!s || !tmAllowed_(s.getName())) return 0;
  var last = s.getLastRow();
  if (last < 2) return 0;
  var fo = mealFolder_();
  s.getRange(2, 3, last - 1, 1).getValues().forEach(function (r) { if (str_(r[0]) && mealTrash_(str_(r[0]), fo)) n++; });
  return n;
}
// MEAL-END

// ==============================================================
//  v20 블라인드: 예전 줄의 날짜 칸에 시각이 남아 있으면 날짜만 남기기 (한 번만 쓰는 정리)
// ==============================================================
// - 새 글은 처음부터 날짜만(고충은 '그 주 월요일 주') 적히므로, 이 함수는 예전에 시각까지 적힌 줄이 있을 때만 뜻이 있어요.
// - 시트 메뉴가 아니라 편집기에서 직접 실행하는 함수예요. 실행하지 않으면 아무것도 바뀌지 않습니다.
// - 먼저 날짜만미리보기()로 바뀔 칸 수만 봅니다 (아무것도 고치지 않음).
// - 날짜만남기기()는 확인 창에서 「예」를 눌러야 바꾸고, 대의원 테스트 모드가 켜져 있으면 멈춥니다.
// - 진짜 장부 탭만 봅니다 (「테스트_」 탭은 보지 않음). 시각이 없는 칸·날짜가 아닌 칸은 건드리지 않습니다.
// - 고충 「받은 주」에 시각이 있으면 날짜가 아니라 그 주 월요일 + ' 주'로 바꿉니다 (고충은 주 단위 원칙).
var DATE_COLS = [
  { tab: 'ISSUE', col: 2, week: false },    // 안건 B열 올린 날
  { tab: 'COMMENT', col: 3, week: false },   // 댓글 C열 날짜
  { tab: 'HIST', col: 2, week: false },      // 처리기록 B열 날짜 (공개 진행 기록)
  { tab: 'GRIEV', col: 2, week: true },      // 고충 B열 받은 주
  { name: TAB.MEAL, col: 4, week: false },   // 식사메뉴 D열 올린 날 (예전에는 시각까지)
  { name: '주간생산계획', col: 4, week: false },   // 주간생산계획 D열 올린 날 (날짜만 적지만 혹시 시각이 있으면)
  { name: ADM_LOG, col: 1, week: false }     // 관리 기록 A열 때 (예전에는 시각까지)
];
function dateColName_(c) { return c.name || TAB[c.tab]; }
function dateCellNew_(v, week) {
  // 돌려주는 값: 바꿀 새 글자. 바꾸지 않을 칸은 ''
  var isD = v instanceof Date, cur = isD ? '' : String(v == null ? '' : v).trim();
  if (!isD && !cur) return '';
  // 시각이 들어 있는 칸만 고칩니다 (날짜만 적힌 칸·날짜가 아닌 칸은 그대로)
  var hasTime = isD ? Utilities.formatDate(v, TZ, 'HH:mm:ss') !== '00:00:00' : dateOnly_(cur) !== cur;
  if (!hasTime) return '';
  var d = isD ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : dateOnly_(cur);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
  return week ? weekOf_(d) + ' 주' : d;   // 고충은 주 단위(그 주 월요일), 나머지는 날짜만
}
function dateScan_(apply) {
  var ss = SpreadsheetApp.getActive(), out = { total: 0, tabs: {} };
  DATE_COLS.forEach(function (c) {
    var s = ss.getSheetByName(dateColName_(c)), n = 0;
    if (s && s.getLastRow() >= 2) {
      var last = s.getLastRow(), v = s.getRange(2, c.col, last - 1, 1).getValues();
      for (var i = 0; i < v.length; i++) {
        var nv = dateCellNew_(v[i][0], c.week);
        if (!nv) continue;
        n++;
        if (apply) s.getRange(i + 2, c.col).setValue(nv);
      }
    }
    out.tabs[dateColName_(c)] = n; out.total += n;
  });
  return out;
}
function dateScanText_(o) { return DATE_COLS.map(function (c) { return '· ' + dateColName_(c) + ': ' + o.tabs[dateColName_(c)] + '칸'; }).join('\n'); }
function 날짜만미리보기() {
  var o = dateScan_(false);
  SpreadsheetApp.getUi().alert('날짜 칸에 시각이 남은 곳 (미리보기, 아무것도 바꾸지 않았어요)', dateScanText_(o) + '\n\n모두 ' + o.total + '칸');
  return o;
}
function 날짜만남기기() {
  var ui = SpreadsheetApp.getUi();
  var live = tmList_().some(function (x) { return x && x.x > Date.now(); });
  if (_TM || live) { ui.alert('대의원 테스트 모드가 켜져 있어 멈췄어요. 테스트 모드를 끄고 다시 실행해 주세요. 아무것도 바꾸지 않았어요.'); return { ok: false, why: 'TM' }; }
  var o = dateScan_(false);
  if (!o.total) { ui.alert('시각이 남은 날짜 칸이 없어요. 아무것도 바꾸지 않았어요.'); return { ok: true, changed: 0 }; }
  var ans = ui.alert('예전 줄의 날짜 칸에서 시각을 지울까요?', dateScanText_(o) + '\n\n모두 ' + o.total + '칸을 날짜만(고충은 그 주 월요일) 남겨요. 글 내용과 줄 순서는 그대로예요.\n먼저 시트의 [파일] → [버전 기록]에서 지금 상태를 확인해 두면 되돌릴 수 있어요.', ui.ButtonSet.YES_NO);
  if (ans !== ui.Button.YES) { ui.alert('취소했어요. 아무것도 바꾸지 않았어요.'); return { ok: false, why: 'CANCEL' }; }
  var done = withLock_(function () { return dateScan_(true); });
  try { CacheService.getScriptCache().remove('dver'); } catch (e) {}
  ui.alert('날짜만 남겼어요.\n\n' + dateScanText_(done) + '\n\n모두 ' + done.total + '칸');
  return { ok: true, changed: done.total };
}

// ==============================================================
//  v20 블라인드 정리: 차단용 표식 7일, 알림 주소 90일
// ==============================================================
// - 안건(I열)·댓글(H열)의 차단용 표식은 글이 올라온 날부터 7일이 지나면 비워요. 그 뒤에는 그 글로 차단할 수 없어요.
// - 알림 주소는 마지막으로 다시 등록한 날부터 90일이 지나면 지워요. 앱은 알림을 켠 휴대폰이 열릴 때 조용히 다시 등록해요.
// - 앱을 열 때(getData) 하루 한 번만 정리해요. 새 트리거는 만들지 않아요. 날짜는 날짜만 기록해요.
var REF_KEEP_DAYS = 7, REF_GONE = '지움';
var PUSH_KEEP_DAYS = 90;
function blindCleanMaybe_() {
  try {
    var props = PropertiesService.getScriptProperties(), key = 'blindClean' + (_TM ? 'T' : ''), today = today_();
    if (props.getProperty(key) === today) return;
    withLock_(function () {
      if (props.getProperty(key) === today) return;
      refPurge_();
      if (!_TM) pushExpire_();
      props.setProperty(key, today);
    });
  } catch (e) {}
}
function refPurge_() {
  var cut = addDays_(today_(), -REF_KEEP_DAYS), n = 0;   // 올라온 날이 cut보다 앞이면 7일이 지난 글
  [[TAB.ISSUE, 2, 9], [TAB.COMMENT, 3, 8]].forEach(function (c) {
    var s = SpreadsheetApp.getActive().getSheetByName(_TM ? tmName_(c[0]) : c[0]);
    if (!s || s.getLastRow() < 2 || s.getMaxColumns() < c[2]) return;
    var v = s.getRange(2, 1, s.getLastRow() - 1, c[2]).getValues();
    for (var i = 0; i < v.length; i++) {
      var ref = str_(v[i][c[2] - 1]);
      if (!/^[0-9a-f]{24}$/i.test(ref)) continue;
      var d = day_(v[i][c[1] - 1]);
      if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d >= cut) continue;   // 7일 안이면 그대로
      s.getRange(i + 2, c[2]).setValue(REF_GONE); n++;        // 표식 칸만 바꿔요. 날짜를 못 읽는 줄도 지워요 (언제까지인지 알 수 없으므로)
    }
  });
  return n;
}
function pushExpire_() {
  var p = PropertiesService.getScriptProperties(), all = p.getProperties(), cut = addDays_(today_(), -PUSH_KEEP_DAYS), n = 0;
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('psub_') !== 0) return;
    var o = null; try { o = JSON.parse(all[k]); } catch (e) {}
    var d = o ? day_(o.d || o.w) : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d < cut) { p.deleteProperty(k); n++; }
  });
  return n;
}

// ==============================================================
//  PROD-BEGIN 주간생산계획 (식사메뉴와 같은 방식)
// ==============================================================
// ■ 대의원이 앱에서 주간생산계획 사진을 올리면(앱이 줄이고 JPG로 바꿈) 시트와 같은 드라이브 폴더 안
//   「소통창구_주간생산계획」 폴더에 저장하고, 숨김 탭 「주간생산계획」에 기간·파일 번호·올린 날(날짜만)을 적어요.
//   글자 읽기(OCR)는 하지 않아요. 사진은 공개 링크로 공유하지 않고, 입장 코드로 들어온 휴대폰에만 서버가 직접 사진 내용을 보내 줘요.
//   내리거나 바꾸면 예전 사진은 드라이브 휴지통으로만 가요(30일 안에 드라이브에서 되살릴 수 있어요).
//   테스트 모드에서는 「테스트_주간생산계획」 탭과 「소통창구_주간생산계획_테스트」 폴더만 써요.
// ■ 식사메뉴 함수는 고치지 않고, 같은 도우미(드라이브 폴더 찾기·휴지통·날짜 도우미)를 함께 써요.
var PROD = { tab: '주간생산계획', folder: '소통창구_주간생산계획', testFolder: '소통창구_주간생산계획_테스트', prefix: '주간생산계획_', cols: 7, keep: 12, maxDays: 31, per10m: 30, img10m: 3000,
  head: ['시작일', '끝나는 날', '파일 번호 (드라이브)', '올린 날', '상태', '크기', '파일 이름'], on: '공개', off: '내림' };
function prodTabName_() { var n = PROD.tab; return _TM && tmReal_().indexOf(n) >= 0 ? TM.prefix + n : n; }
function prodSheetRead_() { return SpreadsheetApp.getActive().getSheetByName(prodTabName_()); }   // 읽을 때는 만들지 않음
function prodSheet_() {
  var ss = SpreadsheetApp.getActive(), name = prodTabName_(), s = ss.getSheetByName(name);
  if (!s) {
    if (_TM) s = tmMake_(name);
    else { s = ss.insertSheet(name); try { s.hideSheet(); } catch (e) {} }
  }
  if (!str_(s.getRange(1, 1).getValue())) { s.getRange(1, 1, 1, PROD.cols).setValues([PROD.head]); try { s.setFrozenRows(1); } catch (e) {} }
  return s;
}
function prodRows_() {
  var s = prodSheetRead_();
  if (!s) return [];
  var last = s.getLastRow();
  if (last < 2) return [];
  return s.getRange(2, 1, last - 1, PROD.cols).getValues().map(function (r, i) {
    return { row: i + 2, from: dayN_(r[0]), to: dayN_(r[1]), fid: str_(r[2]), at: dateOnly_(day_(r[3])), state: str_(r[4]) || PROD.on, size: str_(r[5]), name: str_(r[6]) };
  }).filter(function (x) { return x.fid && /^\d{4}-\d{2}-\d{2}$/.test(x.from) && /^\d{4}-\d{2}-\d{2}$/.test(x.to); });
}
function prodKey_(fid) { fid = str_(fid); return fid ? sha256_('prod:' + fid).slice(0, 20) : ''; }   // 식사메뉴 지문과 겹치지 않게 다른 앞말
function prodSort_(l) { return l.sort(function (a, b) { return a.from < b.from ? 1 : a.from > b.from ? -1 : b.row - a.row; }); }   // 같은 시작일이면 나중에 올린 줄이 앞. 시각을 쓰지 않음
// 조합원 응답용: 공개된 것만, 최근 PROD.keep개 (파일 번호 대신 지문 k만 보냄)
function prodPub_() {
  try {
    return prodSort_(prodRows_().filter(function (x) { return x.state === PROD.on; })).slice(0, PROD.keep).map(function (x) {
      var d = mealDims_(x.size);
      return { k: prodKey_(x.fid), from: x.from, to: x.to, at: x.at.slice(0, 10), w: d.w, h: d.h };
    });
  } catch (e) { return []; }
}
function prodList_() {
  return prodSort_(prodRows_()).slice(0, 40).map(function (x) {
    var d = mealDims_(x.size);
    return { row: x.row, k: prodKey_(x.fid), check: prodKey_(x.fid), from: x.from, to: x.to, at: x.at, state: x.state, size: x.size, w: d.w, h: d.h };
  });
}
function prodFolder_() {
  var p = admProps_(), ssId = SpreadsheetApp.getActive().getId(), key = _TM ? 'prodFolderT' : 'prodFolder';
  var saved = str_(p.getProperty(key)).split('|'), f = saved[0] === ssId ? folderById_(saved[1]) : null;   // 시트를 복사했으면 새로 찾음
  if (!f) f = childFolder_(sheetParent_(ssId), _TM ? PROD.testFolder : PROD.folder);
  p.setProperty(key, ssId + '|' + f.getId());
  return f;
}
function prodFind_(k, onlyOn) {
  k = str_(k);
  if (!/^[0-9a-f]{20}$/.test(k)) return null;
  return prodRows_().filter(function (x) { return prodKey_(x.fid) === k && (!onlyOn || x.state === PROD.on); })[0] || null;
}
function prodUpload_(a) {
  var from = normDate_(a.from), to = normDate_(a.to);
  if (!from || !to) throw new Error('기간을 달력에서 골라 주세요');
  if (to < from) throw new Error('끝나는 날이 시작일보다 앞이에요');
  if (dDiff_(from, to) > PROD.maxDays) throw new Error('기간은 한 달까지만 정할 수 있어요');
  var data = str_(a.data);
  if (!data || data.length > ADM.uploadMax || !/^[A-Za-z0-9+/=]+$/.test(data)) throw new Error('사진이 너무 크거나 깨졌어요. 다시 골라 주세요');
  if (data.slice(0, 4) !== '/9j/') throw new Error('앱에서 줄인 JPG 사진만 올릴 수 있어요. 앱을 새로고침한 뒤 다시 해 주세요');
  var w = Math.max(0, Math.min(20000, Math.round(Number(a.w) || 0))), h = Math.max(0, Math.min(20000, Math.round(Number(a.h) || 0)));
  var row0 = Number(a.row) || 0;
  throttle_('adm_prod', PROD.per10m);
  var folder = prodFolder_(), name = PROD.prefix + from + '~' + to + '.jpg';
  var file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(data), 'image/jpeg', name)), fid = file.getId(), old = '';
  var out;
  try {
    out = withLock_(function () {
      var s = prodSheet_(), row = row0;
      var vals = [from, to, fid, today_(), PROD.on, (w && h ? w + 'x' + h + ' · ' : '') + Math.round(data.length * 0.75 / 1024) + 'KB', name];
      if (row) {
        if (row < 2 || row > s.getLastRow()) throw new Error('그 주간생산계획이 없어요. 새로고침해 주세요');
        var cur = s.getRange(row, 1, 1, PROD.cols).getValues()[0];
        if (prodKey_(cur[2]) !== str_(a.check)) throw new Error('그 사이에 바뀌었어요. 새로고침해 주세요');
        old = str_(cur[2]);
        s.getRange(row, 1, 1, PROD.cols).setValues([vals]);
      } else { s.appendRow(vals); row = s.getLastRow(); }
      return { row: row, k: prodKey_(fid), from: from, to: to };
    });
  } catch (e) { try { file.setTrashed(true); } catch (x) {} throw e; }   // 시트에 못 적었으면 방금 올린 사진도 휴지통으로
  if (old && old !== fid) out.oldTrashed = mealTrash_(old, folder);
  return out;
}
function prodOff_(a) {
  var out = withLock_(function () {
    var s = prodSheetRead_(), row = Number(a.row) || 0;
    if (!s || row < 2 || row > s.getLastRow()) throw new Error('그 주간생산계획이 없어요. 새로고침해 주세요');
    var cur = s.getRange(row, 1, 1, PROD.cols).getValues()[0];
    if (prodKey_(cur[2]) !== str_(a.check)) throw new Error('그 사이에 바뀌었어요. 새로고침해 주세요');
    s.getRange(row, 5).setValue(PROD.off);
    return { fid: str_(cur[2]) };
  });
  return { trashed: mealTrash_(out.fid, prodFolder_()) };
}
function prodImg_(k) {
  throttle_('rate_prod', PROD.img10m);
  var x = prodFind_(k, true);
  if (!x) throw new Error('PROD_GONE');
  var f;
  try { f = DriveApp.getFileById(x.fid); } catch (e) { throw new Error('PROD_GONE'); }
  if (f.isTrashed()) throw new Error('PROD_GONE');
  var d = mealDims_(x.size);
  return { k: str_(k), mime: 'image/jpeg', data: Utilities.base64Encode(f.getBlob().getBytes()), w: d.w, h: d.h, from: x.from, to: x.to };
}
// 조합원 앱: 입장 코드가 맞는 휴대폰에만 사진 내용을 보내요 (공개 링크 없음)
function prodImg(key, k) { gate_(key); return prodImg_(k); }
// 테스트 기록 비우기 전에: 「테스트_주간생산계획」에 적힌 사진 중 테스트 폴더 안에 있는 것만 휴지통으로
function prodTrashTest_() {
  if (!_TM) return 0;
  var s = SpreadsheetApp.getActive().getSheetByName(TM.prefix + PROD.tab), n = 0;
  if (!s || !tmAllowed_(s.getName())) return 0;
  var last = s.getLastRow();
  if (last < 2) return 0;
  var fo = prodFolder_();
  s.getRange(2, 3, last - 1, 1).getValues().forEach(function (r) { if (str_(r[0]) && mealTrash_(str_(r[0]), fo)) n++; });
  return n;
}
// PROD-END

//  사진 올리고 일정 만들기: 사진 글자 읽기 (구글 드라이브 무료 글자 인식)
//  사진은 시트 주인 드라이브에 잠깐 올리고, 글자를 읽은 구글 문서를 만든 뒤 둘 다 바로 완전히 지워요.
//  시트·속성·기록에는 사진도 읽은 글도 남기지 않아요. 돌려주는 값은 {ok, text} 또는 {ok:false, why}.
// ==============================================================
var PHOTO_OCR = { tag: 'sotong8_ocr_tmp_', maxB64: 2800000, per10m: 40, maxText: 12000 };
function photoOcrDrop_(id) {
  if (!id) return;
  try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {}
  try { if (typeof Drive !== 'undefined' && Drive.Files && Drive.Files.remove) Drive.Files.remove(id); } catch (e) {}
}
function photoOcrSweep_() {   // 지난번에 지우지 못한 임시 파일이 있으면 먼저 지워요
  try {
    var it = DriveApp.searchFiles('title contains "' + PHOTO_OCR.tag + '" and trashed = false'), n = 0;
    while (it.hasNext() && n < 20) { photoOcrDrop_(it.next().getId()); n++; }
  } catch (e) {}
}
function photoOcrMakeDoc_(img, name) {
  var blob = img.getBlob(), F = Drive.Files, doc = null;
  if (typeof F.insert === 'function') doc = F.insert({ title: name, mimeType: MimeType.GOOGLE_DOCS }, blob, { ocr: true, ocrLanguage: 'ko' });
  else if (typeof F.create === 'function') doc = F.create({ name: name, mimeType: MimeType.GOOGLE_DOCS }, blob, { ocrLanguage: 'ko' });
  else if (typeof F.copy === 'function') doc = F.copy({ name: name, mimeType: MimeType.GOOGLE_DOCS }, img.getId(), { ocrLanguage: 'ko' });
  return doc && doc.id ? String(doc.id) : '';
}
function photoOcr_(a) {
  var data = str_(a.data);
  if (!data || !/^[A-Za-z0-9+/=]+$/.test(data)) return { ok: false, why: 'bad' };
  if (data.length > PHOTO_OCR.maxB64) return { ok: false, why: 'big' };
  var jpg = data.slice(0, 4) === '/9j/', png = data.slice(0, 8) === 'iVBORw0K';
  if (!jpg && !png) return { ok: false, why: 'bad' };
  if (typeof Drive === 'undefined' || !Drive || !Drive.Files) return { ok: false, why: 'off' };
  throttle_('adm_photo_ocr', PHOTO_OCR.per10m);
  photoOcrSweep_();
  var name = PHOTO_OCR.tag + Utilities.getUuid().slice(0, 8), imgId = '', docId = '', why = '', text = '';
  try {
    imgId = DriveApp.createFile(Utilities.newBlob(Utilities.base64Decode(data), jpg ? 'image/jpeg' : 'image/png', name + (jpg ? '.jpg' : '.png'))).getId();
    docId = photoOcrMakeDoc_(DriveApp.getFileById(imgId), name + '_doc');
    if (!docId) why = 'off';
    else {
      text = String(DocumentApp.openById(docId).getBody().getText() || '').replace(/\r\n?/g, '\n').trim();
      if (!text) why = 'empty';
    }
  } catch (e) {
    var m = String(e && e.message || e);
    why = /not enabled|is not defined|Drive API|access not granted|권한|permission/i.test(m) ? 'off' : 'fail';
  } finally {
    photoOcrDrop_(docId);
    photoOcrDrop_(imgId);
  }
  if (why) return { ok: false, why: why };
  return { ok: true, text: text.slice(0, PHOTO_OCR.maxText) };
}


// ==============================================================
//  v24 앱 안 「글 붙여넣고 일정 만들기」·「사진 올리고 일정 만들기」: Gemini 무료 키로 문맥 정리
//  글이나 사진(휴대폰에서 줄인 JPEG base64)을 받아 Gemini에게 한 번 보내고, 정리된 일정 초안만 돌려줘요.
//  사진은 드라이브·시트·속성 어디에도 저장하지 않아요. 키는 머리글로만 보내고 기록·응답에 남기지 않아요.
//  키가 없거나 무료 한도·오류면 { mode: 'fallback', reason } 를 돌려주고, 화면은 기존 규칙(휴대폰 안)으로 찾아요.
// ==============================================================
var AIEV = { per10m: 30, perDay: 80, maxText: 6000, maxB64: 2800000, maxItems: 30 };
var AIEV_KINDS = ['공동연차', '행사', '회의', '교육', '기타'];   // 앱 일정 「종류」 고르기 칸과 같은 목록 (index.html KIND_OPTS.event)
var AIEV_SCHEMA = {
  type: 'OBJECT',
  properties: {
    plan: { type: 'BOOLEAN' },
    lines: { type: 'ARRAY', items: { type: 'STRING' } },
    items: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
      title: { type: 'STRING' }, kind: { type: 'STRING' }, date: { type: 'STRING' }, end: { type: 'STRING' },
      time: { type: 'STRING' }, place: { type: 'STRING' }, note: { type: 'STRING' }, line: { type: 'STRING' }, warn: { type: 'STRING' } },
      required: ['title', 'kind', 'date'] } }
  },
  required: ['plan', 'lines', 'items']
};
var AIEV_WD = '일월화수목금토';
function aiEvDay_(iso) { var p = iso.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
function aiEvIso_(d) { return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
function aiEvPrompt_(isImg) {
  var today = today_(), t0 = aiEvDay_(today), cal = [];
  for (var i = -7; i <= 27; i++) { var d = new Date(t0.getTime() + i * 864e5); cal.push(aiEvIso_(d) + '(' + AIEV_WD.charAt(d.getUTCDay()) + ')'); }
  return [
    '너는 충주2공장 노동조합 8선거구 소통창구 앱의 일정 정리 도우미야. ' + (isImg ? '아래 사진' : '아래 글') + '을 읽고 앱 달력에 올릴 일정 초안을 JSON으로만 답해.',
    '오늘은 ' + today + '(' + AIEV_WD.charAt(t0.getUTCDay()) + '요일, 한국 시간)이야. 한 주는 월요일에 시작해.',
    '날짜 계산표(지난주~4주 뒤): ' + cal.join(' '),
    '1. 먼저 전체 문맥을 파악해: 카톡 공지, 회사 안내문, 노조 일정, 식사·커피차·간식 안내, 또는 주간생산계획 표인지.',
    '2. "내일", "모레", "이번 주 금요일", "다음 주 월~수" 같은 말은 위 계산표로 정확한 YYYY-MM-DD로 바꿔. 연도가 없으면 오늘 기준 앞뒤 6개월 안에 드는 연도로 골라.',
    '3. date·end는 반드시 달력에 있는 날짜(YYYY-MM-DD). 2월 31일처럼 없는 날짜면 date를 비우고 warn에 "날짜를 확인해 주세요"라고 적어. 하루짜리면 end는 빈 문자열. 기간이면 end에 마지막 날.',
    '4. title은 그 일정을 한눈에 알 수 있는 자연스럽고 짧은 한국어(20자 안팎). 머리말·이모지·괄호 장식·"안내드립니다" 같은 인사말은 빼고 핵심만. note는 꼭 필요한 정보만 짧게(대상, 준비물 등). 글에 없는 내용은 지어내지 마.',
    '5. 사람 이름, 전화번호, 사번 같은 개인 정보는 옮기지 마. "' + AIEV_NO + '"라는 말은 쓰지 말고 조합원, 모두, 선거구로 바꿔 써.',
    '6. kind는 반드시 다음 중 하나: ' + AIEV_KINDS.join(', ') + '. 연차·휴무 일괄 사용=공동연차, 송년회·체육대회·커피차·식사·행사=행사, 협의회·대의원대회·간담회·회의=회의, 안전교육·교육·설명회=교육, 그 밖=기타.',
    '7. time은 24시간 HH:MM 또는 HH:MM~HH:MM, 없으면 빈 문자열. place는 장소, 없으면 빈 문자열.',
    '8. 주간생산계획 표(날짜별·라인별 제품 생산 계획)라면 plan=true. lines에 표에 나온 라인 이름(예: "병", "CAN 1", "CAN 2", "PET")을 표 순서대로. items는 날짜·라인마다 하나: title="생산계획", kind="기타", line=라인 이름,',
    '   note는 제품마다 정확히 한 줄 "M/D 제품명 규격 입수 용도 N병 / N상자" (예: "12/14 클라우드 생 500ml 20입 내수 120,000병 / 6,000상자"). 작업 시간, 교대 시간, CIP, 세척, 교육 줄은 넣지 마. 수량을 못 읽으면 그 칸은 빼고 적어.',
    '9. 주간생산계획 표가 아니면 plan=false, lines=[], line은 빈 문자열.',
    '10. 일정이 하나도 없으면 items=[]. 같은 일정은 한 번만. 최대 ' + AIEV.maxItems + '개.'
  ].join('\n');
}
function aiEvDate_(v) {
  var s = str_(v), m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (!m) return null;
  var y = +m[1], mo = +m[2], d = +m[3], t = new Date(Date.UTC(y, mo - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return null;
  return aiEvIso_(t);
}
var AIEV_NO = '\uB3D9\uB8CC';   // 앱에서 쓰지 않는 낱말 (조합원·모두·선거구로 바꿈)
function aiEvWord_(s) { return str_(s).split(AIEV_NO).join('조합원'); }
function aiEvClean_(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('not an object');
  var plan = o.plan === true, today = today_(), tday = aiEvDay_(today).getTime();
  var one = function (v, n) { return aiEvWord_(str_(v).replace(/\s*\n\s*/g, ' ')).slice(0, n); };
  var lines = (Array.isArray(o.lines) ? o.lines : []).map(function (x) { return one(x, 12); }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).slice(0, 8);
  if (!plan) lines = [];
  var items = (Array.isArray(o.items) ? o.items : []).filter(function (x) { return x && typeof x === 'object'; }).slice(0, AIEV.maxItems).map(function (x) {
    var warn = one(x.warn, 80), rawD = str_(x.date), rawE = str_(x.end), date = aiEvDate_(rawD), end = aiEvDate_(rawE);
    if (!date) { if (rawD) warn = warn || '날짜(' + rawD.slice(0, 12) + ')가 달력에 없어요. 날짜를 확인해 주세요'; date = ''; }
    if (rawE && !end) warn = warn || '끝나는 날(' + rawE.slice(0, 12) + ')이 달력에 없어요. 확인해 주세요';
    if (!end || end === date || (date && end < date)) end = '';
    if (date && !warn && Math.abs(aiEvDay_(date).getTime() - tday) > 200 * 864e5) warn = '연도를 한 번 확인해 주세요';
    var kind = one(x.kind, 10); if (AIEV_KINDS.indexOf(kind) < 0) kind = '기타';
    var note = aiEvWord_(str_(x.note)).split(/\r?\n/).map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(function (l) {
      return l && !(plan && (/CIP|세척|교육/i.test(l) || /\d{1,2}\s*:\s*\d{2}/.test(l)));
    }).join(plan ? '\n' : ' ').slice(0, 300);
    var line = plan ? one(x.line, 12) : '';
    if (plan && line && lines.indexOf(line) < 0) lines.push(line);
    return { title: one(x.title, 100) || (plan ? '생산계획' : ''), kind: kind, date: date, end: end, time: one(x.time, 40), place: one(x.place, 80), note: note, line: line, warn: warn };
  }).filter(function (x) { return x.title && (x.date || x.warn); });
  return { mode: 'ai', plan: plan && items.length > 0, lines: plan ? lines : [], items: items };
}
function aiParseEvents_(a) {
  a = a || {};
  var text = str_(a.text).slice(0, AIEV.maxText), img = str_(a.image), mime = str_(a.mimeType) || 'image/jpeg';
  if (!text && !img) return { mode: 'fallback', reason: 'error', detail: '읽을 글이나 사진이 없어요' };
  if (img) {
    if (img.length > AIEV.maxB64 || !/^[A-Za-z0-9+/=]+$/.test(img)) return { mode: 'fallback', reason: 'error', detail: '사진이 너무 크거나 깨졌어요' };
    if (['image/jpeg', 'image/png', 'image/webp'].indexOf(mime) < 0) mime = 'image/jpeg';
  }
  var key = geminiKey_();
  if (!key) return { mode: 'fallback', reason: 'no_key' };
  try { throttle_('adm_aiev', AIEV.per10m); } catch (e) { return { mode: 'fallback', reason: 'quota', detail: '잠깐 사이에 많이 읽었어요. 10분 뒤 다시 해 주세요' }; }
  var p = admProps_(), dk = 'aiDay_' + today_(), used = Number(p.getProperty(dk) || 0);
  if (used >= AIEV.perDay) return { mode: 'fallback', reason: 'quota', detail: '오늘 AI 정리를 많이 했어요 (무료 한도 보호)' };
  p.setProperty(dk, String(used + 1));
  var parts = [{ text: aiEvPrompt_(!!img) }];
  if (img) parts.push({ inlineData: { mimeType: mime, data: img.replace(/^data:[^,]*,/, '') } });
  else parts.push({ text: '--- 붙여 넣은 글 시작 ---\n' + text + '\n--- 붙여 넣은 글 끝 ---' });
  var g = gemPost_(key, { contents: [{ role: 'user', parts: parts }], generationConfig: { responseMimeType: 'application/json', responseSchema: AIEV_SCHEMA, temperature: 0 } });
  if (g.code !== 200) { var w = gemWhy_(g); return { mode: 'fallback', reason: w.reason, detail: w.detail, code: g.code || 0, tried: (g.tried || []).length, att: g.att || [], ms: g.ms || 0 }; }
  var json = null;
  try { json = JSON.parse(String(g.resp.getContentText() || '')); } catch (e) {}
  var cand = json && json.candidates && json.candidates[0];
  if (!cand || !cand.content || !cand.content.parts) return { mode: 'fallback', reason: 'error', detail: 'AI가 내용을 돌려주지 않았어요' };
  var out = cand.content.parts.filter(function (q) { return q && !q.thought; }).map(function (q) { return q && q.text ? String(q.text) : ''; }).join('').replace(/^\s*\x60\x60\x60(?:json)?\s*/i, '').replace(/\s*\x60\x60\x60\s*$/, '');
  try { var res = aiEvClean_(JSON.parse(out)); res.model = g.model; res.att = g.att || []; res.ms = g.ms || 0; return res; } catch (e) { return { mode: 'fallback', reason: 'error', detail: 'AI 답을 읽지 못했어요' }; }
}

// ==============================================================
//  v25 Gemini 모델 고르기: 구글이 모델을 내리거나 이름을 바꿔도(404) 무료로 쓸 수 있는 다음 모델로 한 번 더 시도해요.
//  잘 된 모델 이름만 스크립트 속성 gemModel 에 적어 둬요 (키가 아니라 비밀이 아님). 키는 머리글로만 보내요.
// ==============================================================
// v26: 사진 일정 정리는 빠른 lite 모델이 먼저 (라이브에서 3.1-flash-lite가 사진을 7초 안에 정확히 읽음). 큰 모델은 뒤에
var GEM_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.8-flash'];
var GEM_BUDGET_MS = 25000;
var GEM_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
function gemErrText_(resp) { try { var j = JSON.parse(String(resp.getContentText() || '')); var e = (j && j.error) || {}; return String(e.status || '') + ' ' + String(e.message || '') + ' ' + JSON.stringify(e.details || ''); } catch (x) { return ''; } }
function gemSkip_(code, et) {   // 이 모델은 못 쓰니 다음 모델로 (모델 없음·지원 안 함·무료 한도 0)
  if (code === 404) return true;
  if (code === 400 && /not found|not supported|is not available|unsupported model|NOT_FOUND/i.test(et) && !/API_KEY|API key/i.test(et)) return true;
  if (code === 429 && /limit:\s*0\b|free_tier[^"]*limit[^0-9]*0\b/i.test(et)) return true;
  return false;
}
function gemFind_(key, tried) {   // 내 키로 쓸 수 있는 flash 모델 목록에서 아직 안 써 본 것 고르기
  try {
    var resp = UrlFetchApp.fetch(GEM_URL + '?pageSize=200', { method: 'get', headers: { 'x-goog-api-key': key }, muteHttpExceptions: true });
    if (resp.getResponseCode() !== 200) return [];
    var ms = (JSON.parse(String(resp.getContentText() || '')).models || []).filter(function (m) {
      var n = str_(m.name).replace(/^models\//, '');
      return /^gemini-[0-9.]+-flash(-lite)?$/.test(n) && (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0 && tried.indexOf(n) < 0;
    }).map(function (m) { return str_(m.name).replace(/^models\//, ''); });
    var ver = function (n) { return parseFloat((/^gemini-([0-9.]+)/.exec(n) || [0, '0'])[1]) || 0; };
    ms.sort(function (a, b) { var la = /-lite$/.test(a) ? 1 : 0, lb = /-lite$/.test(b) ? 1 : 0; return la - lb || ver(b) - ver(a); });
    return ms.slice(0, 3);
  } catch (e) { return []; }
}
// body: generateContent 요청. 돌려주는 값: { resp, code, model, et, tried } (resp 는 마지막 응답, 연결 실패면 null)
function gemPost_(key, body) {
  // v26: 시간 관리. 한 번 부를 때 모델을 여러 개 시도해도 전체가 화면 기다림(90초)·Apps Script 한도 안에 끝나게
  //      새 시도는 시작 후 GEM_BUDGET_MS 안에서만 하고, 연결이 끊기거나 늦어 예외가 나도 다음 모델로 넘어가요.
  var t0 = Date.now(), p = PropertiesService.getScriptProperties(), saved = str_(p.getProperty('gemModel')).split('|')[0];
  var list = [saved].concat(GEM_MODELS, [str_(NOTICE.model).replace(/^models\//, '')]).filter(function (m, i, a) { return m && a.indexOf(m) === i; });
  var tried = [], att = [], found = false, last = { resp: null, code: 0, model: '', et: '' }, noSchema = false;
  for (var n = 0; n < 6 && list.length; n++) {
    if (n > 0 && Date.now() - t0 > GEM_BUDGET_MS) { last.et = last.et || 'budget'; att.push({ m: '-', c: 'time' }); break; }
    var model = list.shift(), b = body, s0 = Date.now();
    if (noSchema && b.generationConfig && b.generationConfig.responseSchema) { b = JSON.parse(JSON.stringify(body)); delete b.generationConfig.responseSchema; }
    var resp = null;
    try { resp = UrlFetchApp.fetch(GEM_URL + '/' + encodeURIComponent(model) + ':generateContent', { method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: JSON.stringify(b), muteHttpExceptions: true }); }
    catch (e) { tried.push(model); att.push({ m: model, c: 'net', s: Math.round((Date.now() - s0) / 100) / 10 }); last = { resp: null, code: 0, model: model, et: 'net' }; continue; }
    var code = resp.getResponseCode(), et = code === 200 ? '' : gemErrText_(resp);
    tried.push(model); att.push({ m: model, c: code, s: Math.round((Date.now() - s0) / 100) / 10 });
    last = { resp: resp, code: code, model: model, et: et };
    if (code === 200) { if (model !== saved) p.setProperty('gemModel', model + '|' + today_()); break; }
    if (code === 400 && !noSchema && /responseSchema|response_schema|schema|Unknown name|Invalid JSON payload/i.test(et) && !/API_KEY|API key/i.test(et)) { noSchema = true; list.unshift(model); tried.pop(); continue; }
    if (!gemSkip_(code, et) && code < 500) break;   // 404·무료 한도 0·500/503(붐빔)은 다음 모델로
    if (model === saved) p.deleteProperty('gemModel');
    if (!list.length && !found) { found = true; list = gemFind_(key, tried); }
  }
  last.tried = tried; last.att = att; last.ms = Date.now() - t0;
  return last;
}
// 실패를 짧은 이유로 (키 값·구글 원문은 돌려주지 않아요)
function gemWhy_(g) {
  var c = g.code, et = g.et || '';
  if (g.et === 'budget') return { reason: 'slow', detail: 'AI 응답이 너무 늦어요' };
  if (!g.resp) return { reason: 'net', detail: 'AI 서버에 연결하지 못했어요' };
  if (c === 401 || c === 403 || (c === 400 && /API_KEY|API key/i.test(et))) return { reason: 'key', detail: 'AI 키가 맞지 않거나 막혔어요' };
  if (c === 429) return { reason: 'quota', detail: 'AI 무료 사용량을 다 썼어요' };
  if (gemSkip_(c, et)) return { reason: 'model', detail: '쓸 수 있는 AI 모델을 찾지 못했어요' };
  if (c >= 500) return { reason: 'busy', detail: 'AI 서버가 잠시 바빠요' };
  return { reason: 'error', detail: 'AI가 요청을 받지 않았어요' };
}
