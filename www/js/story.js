'use strict';
/* 이야기: 주민의 부탁, 달지기의 자장가, 중요한 장면의 대사.
   달이 깨지던 밤 주민들도 저마다 하나씩 잊었다. 부탁을 들어주면 기억과 함께 자장가 한 줄이 돌아온다.
   부탁 번호(h0a 등)는 저장 기록에 남으므로 바꾸거나 지우지 않는다. 새 부탁은 덧붙이기만 한다.

   need: 열리는 때(끝낸 큰 임무 수), lv: 권장 레벨이자 경험치 기준
   g(할 일): win 이기기 / tame 길들이기 / jar 항아리 / find 찾기 / bring 가져다주기 / talk 만나기 / with 함께 오기
   대사는 한 칸이 한 장. ['이름', '말']은 다른 사람이나 해설. song: 되찾는 자장가 줄 번호 */
const REQ = {
  /* 도예가 흙비 */
  h0a: { by: 'h0', need: 1, lv: 3, t: '들판의 항아리', d: '들판에 놓인 항아리 3개를 열어 본다.', g: { k: 'jar', z: 'field', n: 3 }, r: { gold: 120, reed: 3 },
    ask: ['어머, 손님이네요. 마침 잘 왔어요. 들판에 내가 구운 항아리를 잔뜩 내놓았거든요.', '그런데 비가 온 뒤로 금이 갔을까 봐 걱정이에요. 세 개만 열어 봐 줄래요? 안에 든 건 가져도 돼요.'], wait: ['들판 길가를 잘 보면 반짝이는 항아리가 있어요. 세 개면 돼요.'], end: ['다 멀쩡하다고요? 다행이다! 역시 천천히 말린 보람이 있네요.', '그런데 이상하죠. 이 항아리 굽는 법, 분명 누가 가르쳐 줬는데… 그 얼굴이 떠오르질 않아요. 달이 깨지던 밤부터요.'] },
  h0b: { by: 'h0', need: 4, lv: 14, t: '붉은 흙의 기억', d: '붉은턱 산지에서 붉은 흙 3덩이를 찾는다.', g: { k: 'find', z: 'mount', n: 3, it: '붉은 흙', c: '#e0633a' }, r: { gold: 500, honey: 2 }, song: 0,
    ask: ['꿈을 꿨어요. 누군가 붉은 흙을 쥐여 주면서 둥글게, 더 둥글게, 하고 웃었어요.', '그런 흙은 산지에만 있어요. 세 덩이만 찾아 주면, 그 얼굴이 생각날 것 같아요.'], wait: ['산지에서 붉게 빛나는 흙이에요. 천천히 찾아도 괜찮아요.'], end: ['이 냄새… 아. 엄마예요. 엄마가 내 손을 감싸고 물레를 돌려 줬어요.', '달을 닮은 항아리를 만들어 두면, 길 잃은 빛이 들어와 잘 수 있다고 했어요. 그래서 내가 들판에 항아리를 놓고 있었던 거예요.', '엄마가 흙을 빚으며 부르던 노래도 한 줄 생각났어요. 들어 볼래요?'] },
  /* 직조공 실라 */
  h1a: { by: 'h1', need: 2, lv: 5, t: '풀빛 물들이기', d: '들판에서 잎 기운 공룡을 4마리 이긴다.', g: { k: 'win', z: 'field', e: 'leaf', n: 4 }, r: { gold: 180, berry: 4 },
    ask: ['풀빛 실이 다 떨어졌어요. 잎 기운 공룡이 지나간 자리엔 고운 풀물이 배거든요.', '네 마리쯤 겨루고 오면 옷자락에 넉넉히 묻어 있을 거예요. 부탁해도 될까요?'], wait: ['들판의 잎 기운 공룡이에요. 옷은 안 빨아도 돼요, 그게 필요한 거니까!'], end: ['어쩜, 이렇게 고운 풀빛이라니. 이걸로 봄을 짤 수 있겠어요.', '그런데 이 무늬, 늘 마지막 한 칸에서 손이 멈춰요. 할머니는 끝을 어떻게 맺으셨더라…'] },
  h1b: { by: 'h1', need: 6, lv: 26, t: '눈꽃 실', d: '흰숨 설원에서 눈꽃 실 3타래를 찾는다.', g: { k: 'find', z: 'snow', n: 3, it: '눈꽃 실', c: '#4f8fe6' }, r: { gold: 1400, silver: 2 }, song: 1,
    ask: ['할머니의 베틀 밑에서 하얀 실오라기를 찾았어요. 설원의 얼음꽃에서 뽑은 실이에요.', '세 타래만 있으면 멈춘 무늬를 이어 볼 수 있을 것 같아요. 많이 추울 텐데, 괜찮겠어요?'], wait: ['설원에서 하얗게 빛나는 실이에요. 손이 시리면 꼭 쉬었다 가요.'], end: ['실이 손을 기억하나 봐요. 저절로 움직여요. 달조각 셋, 그리고 그 셋을 덮는 커다란 날개…', '마지막 칸은 달이 아니라 새였어요! 할머니는 달지기를 짜고 계셨던 거예요.', '무늬를 맺을 때마다 흥얼거리시던 노래도 돌아왔어요.'] },
  /* 별지기 미리내 */
  h2a: { by: 'h2', need: 2, lv: 6, t: '떨어진 별', d: '들판에서 별똥별 3개를 찾는다.', g: { k: 'find', z: 'field', n: 3, it: '별똥별', c: '#f7bf2e' }, r: { gold: 200, reed: 4 },
    ask: ['간밤에 별 셋이 들판으로 떨어지는 걸 보았네. 달을 찾으러 내려온 별들이지.', '밟히기 전에 거두어 주겠나? 다시 하늘에 올려 보내야 한다네.'], wait: ['들판에서 노랗게 반짝이는 것이 별이라네. 밤이 아니어도 보일 걸세.'], end: ['허허, 아직 따뜻하구먼. 고맙네. 오늘 밤 이 아이들은 제자리로 돌아갈 게야.', '한데 한 가지 부끄러운 이야기를 하자면… 별자리 이름이 하나 통 떠오르질 않아. 목이 긴 별 옆의, 날개 편 별 말일세.'] },
  h2b: { by: 'h2', need: 4, lv: 14, t: '이름 없는 별자리', d: '이야기꾼 두루에게 별자리의 이름을 묻는다.', g: { k: 'talk', npc: 'h7', n: 1 }, r: { gold: 350, berry: 5 },
    ask: ['그 별자리 이름을 아는 이가 있다면 이야기꾼 두루뿐일 게야. 나하고는 좀… 다툰 사이라서 말이지.', '자네가 슬쩍 물어봐 주겠나? 내가 물었다는 말은 하지 말고.'], wait: ['두루의 집은 책 냄새, 아니 두루마리 냄새가 나는 집일세.'],
    say: ['날개 편 별자리? 미리내가 물어보라 하던가? 후후, 말 안 해도 안다네.', '그 별은 달지기자리라네. 셋이 함께 이름을 지었지. 나와, 미리내와… 또 한 사람. 그런데 그 한 사람이 누구였는지 나도 잊어버렸구먼.', '가서 전해 주게. 다툰 까닭도 이제 잊었으니, 차나 마시러 오라고.'], end: ['달지기자리. 그래, 그 이름이었어.', '…차를 마시러 오라 하던가? 그 고집쟁이가. 허허, 눈에 별가루가 들어갔나 보네.'] },
  h2c: { by: 'h2', need: 6, lv: 28, t: '밤눈이 밝은 친구들', d: '설원에서 눈 기운 공룡을 6마리 이긴다.', g: { k: 'win', z: 'snow', e: 'ice', n: 6 }, r: { gold: 1500, honey: 3 }, song: 2,
    ask: ['설원의 공룡들은 밤눈이 밝아 별을 오래 올려다보지. 그 눈에는 우리가 잊은 하늘이 비친다네.', '겨루며 눈을 마주쳐 보게. 여섯이면 하늘 한 폭이 맞춰질 게야.'], wait: ['설원의 눈 기운 공룡 여섯일세. 겨루는 것도 눈을 맞추는 방법이라네.'], end: ['자네 눈에 하늘이 담겨 왔구먼. 가만… 저기, 셋이 나란히 앉아 별을 세고 있어. 나, 두루, 그리고 해오름이었네.', '우리 셋은 어릴 적 친구였던 게야. 촌장이 되고, 늙고, 서로 잊은 줄도 모르고 살았구먼.', '별 하나 셀 때마다 부르던 노래가 있었지. 이렇게 시작하네.'] },
  /* 농부 보리 */
  h3a: { by: 'h3', need: 1, lv: 4, t: '밭을 지켜라', d: '들판에서 공룡을 4마리 이긴다.', g: { k: 'win', z: 'field', n: 4 }, r: { gold: 150, berry: 6 },
    ask: ['아이고, 큰일이야. 공룡들이 밤마다 보리밭에서 춤을 추고 간다니까!', '미워서 그러는 건 아닌데, 들판에서 넷쯤 몸을 좀 풀어 주면 밤에는 곯아떨어지지 않겠나?'], wait: ['넷이면 충분하네. 너무 세게는 말고!'], end: ['간밤엔 코 고는 소리만 들리더군. 밭이 멀쩡해! 이 열매는 고마움의 표시일세.', '그나저나 창고에 씨앗 주머니가 하나 있는데 뭘 심으려던 건지 영 모르겠단 말이야.'] },
  h3b: { by: 'h3', need: 4, lv: 15, t: '모르는 씨앗', d: '산지의 공룡을 한 마리 길들인다.', g: { k: 'tame', z: 'mount', n: 1 }, r: { gold: 550, reed: 5 }, song: 3,
    ask: ['그 씨앗 말일세, 산지 공룡 털에 붙어 온 게 아닌가 싶어. 거기 녀석들은 냄새로 풀을 가려내거든.', '산지 친구를 하나 사귀어 오면 이 씨앗이 뭔지 물어볼 수 있을 텐데.'], wait: ['산지의 공룡이면 누구든 좋네. 체력을 줄이고 피리를 불면 되지.'], end: ['오, 킁킁거리더니 씨앗 주머니를 베고 눕는구먼! 그렇지, 이건 잠풀 씨앗이야. 베고 자면 좋은 꿈을 꾸지.', '달이 깨지기 전엔 집집마다 잠풀을 심었어. 공룡도 사람도 한 밭에서 잠들었고. 내가 그걸 심으려던 거였네!', '씨를 뿌리며 부르던 노래가 있었어. 가만있자, 이렇게…'] },
  /* 악사 가락 */
  h4a: { by: 'h4', need: 2, lv: 6, t: '들판의 합창', d: '들판의 공룡을 2마리 길들인다.', g: { k: 'tame', z: 'field', n: 2 }, r: { gold: 220, reed: 5 },
    ask: ['당신 피리 소리, 여기까지 들려요. 그 소리에 공룡이 어떻게 대답하는지 궁금해요.', '들판 친구를 둘만 더 사귀고 와서 들려줘요. 받아 적을게요!'], wait: ['들판의 공룡 둘이에요. 약해졌을 때 불면 더 크게 대답해요.'], end: ['낮은 음, 높은 음… 둘이 꼭 묻고 답하는 것 같아요. 이거 노래가 되겠는데요?', '사실 저, 노래 하나를 반만 알아요. 어릴 때부터 머릿속을 맴도는데 뒷부분이 늘 끊겨요.'] },
  h4b: { by: 'h4', need: 4, lv: 17, t: '불의 울음', d: '산지에서 불 기운 공룡을 4마리 이긴다.', g: { k: 'win', z: 'mount', e: 'fire', n: 4 }, r: { gold: 700, silver: 1 }, song: 4,
    ask: ['끊긴 뒷부분은 아주 뜨겁고 낮은 소리였어요. 산지의 불 기운 공룡이 우는 소리처럼요.', '네 마리쯤 만나면 소리가 귀에 남겠죠? 듣고 와서 흉내 내 줘요. 웃지 않을게요, 약속!'], wait: ['산지의 불 기운 공룡 넷이에요. 귀 기울여 들어 줘요.'], end: ['크르릉, 하고 끝에서 살짝 올라간다고요? 풋… 아니, 안 웃었어요. 잠깐, 그거예요!', '이건 자장가예요. 사람이 앞을 부르면 공룡이 뒤를 받는 노래. 그래서 저 혼자서는 늘 반밖에 못 불렀던 거예요.', '이제 한 줄은 제대로 부를 수 있어요.'] },
  /* 요리사 단비 */
  h5a: { by: 'h5', need: 1, lv: 3, t: '새콤한 국', d: '붉은열매 5개를 가져다준다.', g: { k: 'bring', it: 'berry', n: 5 }, r: { gold: 260, honey: 1 },
    ask: ['국이 뭔가 심심해요. 새콤한 게 들어가야 하는데 열매가 똑 떨어졌지 뭐예요.', '붉은열매 다섯 개만 구해다 줄래요? 값은 톡톡히 쳐 드릴게요.'], wait: ['붉은열매 다섯 개요. 잡화 상점에도 있고, 공룡을 이겨도 가끔 나와요.'], end: ['아, 이 냄새! 바로 이거예요. 자, 한 숟갈… 어때요?', '맛있죠? 그런데 저는 어딘가 모자란 것 같아요. 누군가를 위해 끓이던 국인데, 그 사람이 좋아하던 맛이 아니에요.'] },
  h5b: { by: 'h5', need: 2, lv: 6, t: '병원에 보내는 국', d: '병원의 새하에게 국을 전한다.', g: { k: 'talk', npc: 'hospital', n: 1 }, r: { gold: 200, berry: 5 },
    ask: ['국이 식기 전에 병원의 새하에게 가져다줄래요? 환자 돌보느라 끼니를 자꾸 거른대요.', '냄비가 뜨거우니까 조심하고요!'], wait: ['새하는 병원에 있어요. 식기 전에 부탁해요!'],
    say: ['어머, 단비가요? 마침 배가 고프던 참이에요. …후, 따뜻하다.', '이상해요. 처음 먹는 국인데 눈물이 나요. 어릴 때 누가 업고 가서 먹여 준 것 같은…', '단비에게 전해 주세요. 꿀을 조금 넣으면 더 그 맛일 것 같다고요. 어떻게 아느냐고요? 그러게요, 저도 모르겠어요.'], end: ['다 비웠어요? 다행이다. …꿀이요? 새하가 그랬어요?', '저도 방금 꿀을 떠올렸는데. 이상한 일이네요.'] },
  h5c: { by: 'h5', need: 4, lv: 16, t: '꿀 한 숟갈', d: '꿀뭉치 3개를 가져다준다.', g: { k: 'bring', it: 'honey', n: 3 }, r: { gold: 900, revive: 2 }, song: 5,
    ask: ['꿀을 넣어 볼래요. 아끼지 않고 듬뿍. 꿀뭉치 세 개만 있으면 돼요.', '이 국이 누구를 위한 거였는지, 이번엔 꼭 기억해 낼 거예요.'], wait: ['꿀뭉치 세 개예요. 잡화 상점에도 있어요.'], end: ['…아. 열이 펄펄 끓는 동생을 업고, 빗속을 걸어와서, 이 국을 끓였어요.', '새하예요. 새하가 내 동생이에요! 세상에, 바로 앞집에 살면서 둘 다 까맣게 잊고 있었다니.', '당장 가서 안아 줄래요. 아, 그 애가 잠들 때까지 불러 주던 노래도 있어요. 잊기 전에 들려줄게요.'] },
  /* 목수 옹이 */
  h6a: { by: 'h6', need: 2, lv: 5, t: '부러진 망치', d: '무기 상점의 돌쇠에게 망치 수리를 부탁한다.', g: { k: 'talk', npc: 'weapon', n: 1 }, r: { gold: 200, reed: 3 },
    ask: ['에잇, 망치 머리가 날아가 버렸네. 마을 문을 손봐야 하는데 말이야.', '돌쇠에게 좀 전해 주겠나? 늘 하던 대로 고쳐 달라고.'], wait: ['무기 상점의 돌쇠일세. 덩치가 산만 하니 금방 알아볼 걸세.'],
    say: ['옹이 영감 망치로군. 허허, 이번이 몇 번째인지. 여기, 새 머리를 끼워 두었네.', '손잡이 안쪽을 보게. 작은 발자국이 새겨져 있지? 공룡 발자국이야. 영감은 그게 뭔지 모른다고 하더구먼.'], end: ['오, 단단하군! 역시 돌쇠야.', '발자국? 이 망치는 내가 젊을 때부터 쓰던 건데… 누가 새겼는지는 모르겠네. 왠지 볼 때마다 코끝이 찡해.'] },
  h6b: { by: 'h6', need: 4, lv: 18, t: '작은 발자국', d: '산지에서 돌 기운 공룡을 5마리 이긴다.', g: { k: 'win', z: 'mount', e: 'rock', n: 5 }, r: { gold: 800, honey: 2 }, song: 6,
    ask: ['그 발자국, 산지 녀석들 것과 닮았더군. 돌 기운 공룡은 발자국이 저마다 다르다네.', '다섯쯤 겨루면서 발자국 모양을 봐 주겠나? 망치에 새겨진 것과 같은 녀석이 있을지도 몰라.'], wait: ['산지의 돌 기운 공룡 다섯이네. 발밑을 잘 보게.'], end: ['새끼 사이카노스의 발자국이라고? …그래. 도담이. 도담이였어.', '비 오는 날 문 앞에서 떨던 녀석이었지. 문을 열어 주었더니 삼 년을 내 작업장에서 잤네. 망치를 물고 다니다가 제 발자국을 찍어 놓았고.', '그 뒤로 내가 만드는 문에는 빗장을 달지 않아. 언제든 돌아오라고. 허, 그 까닭을 이제야 떠올리다니.', '녀석을 재울 때 콧노래로 부르던 가락일세.'] },
  /* 이야기꾼 두루 */
  h7a: { by: 'h7', need: 4, lv: 13, t: '돌아온 알로사우란', d: '공룡 우리의 모루에게 알로사우란의 소식을 묻는다.', g: { k: 'talk', npc: 'ranch', n: 1 }, r: { gold: 400, berry: 5 },
    ask: ['자네가 들판의 달조각을 거두었다지? 그 알로사우란이 어떤 꿈을 꾸었는지 궁금하구먼.', '공룡 우리의 모루라면 잠꼬대를 들었을 게야. 물어봐 주겠나? 이야기책의 빈 쪽을 채워야 하거든.'], wait: ['모루는 공룡 우리에 있네. 공룡 잠꼬대라면 그 사람을 따를 이가 없지.'],
    say: ['알로사우란? 아, 그 녀석! 빛이 빠지고 나니까 완전히 순둥이야.', '어젯밤엔 자면서 꼬리로 박자를 맞추더라고. 누가 노래라도 불러 주는 것처럼 말이야.', '두루 영감한테 전해 줘. 무서운 꿈은 아니었다고!'], end: ['꼬리로 박자를 맞추었다… 암, 적어 두어야지. 그건 노래를 기억한다는 뜻이라네.', '우두머리들이 빛을 삼킨 건 욕심 때문이 아닐지도 몰라. 어쩌면 무언가를 지키려던 것이었을지도.'] },
  h7b: { by: 'h7', need: 6, lv: 25, t: '큰 아이에게 읽어 주는 이야기', d: '티라노사르를 데리고 이야기꾼의 집에 간다.', g: { k: 'with', sp: 19, n: 1 }, r: { gold: 1600, silver: 2 }, song: 7,
    ask: ['산지의 티라노사르도 돌아왔다지. 부탁이 하나 있네. 그 아이를 데리고 와 주겠나?', '무서워하는 게 아니라, 이야기를 읽어 주고 싶어서 그러네. 이 책 마지막 쪽에 그 아이의 이름이 적혀 있거든.'], wait: ['티라노사르와 함께 다니는 채로 와 주면 되네. 공룡 가방에 있으면 꺼내서 오게.'], end: ['창문으로 머리를 들이민 저 아이 좀 보게. …옛날 옛적에, 달을 품은 새와 세 마리 큰 공룡이 살았단다.', '새가 말했지. 달이 깨지거든 조각을 하나씩 물고 있으렴. 뜨겁고 괴로워도, 아이가 노래로 찾으러 올 때까지.', '…세 우두머리는 미친 게 아니었네. 약속을 지키고 있었던 게야. 제 이름을 잊으면서까지.', '보게, 저 아이가 웃는군. 책 끝에 적힌 노래를 함께 부르세.'] },
  /* 어부 여울 */
  h8a: { by: 'h8', need: 2, lv: 7, t: '물가에 두고 온 것', d: '들판의 못 둘레에서 낚싯바늘 3개를 찾는다.', g: { k: 'find', z: 'field', n: 3, it: '낚싯바늘', c: '#35b9b0', near: 1 }, r: { gold: 220, berry: 4 },
    ask: ['앗, 마침 잘 왔어요! 들판 못가에 낚싯바늘을 흘리고 왔지 뭐예요. 공룡이 밟으면 큰일인데.', '세 개예요. 아버지가 물려주신 거라 꼭 찾아야 해요!'], wait: ['들판 서쪽의 큰 못이에요. 물가를 따라 돌면 반짝일 거예요.'], end: ['찾았다! 고마워요. 이 바늘은 미늘이 없어요. 물고기가 다치지 않거든요.', '그런데 낚아서 놓아줄 거면 왜 낚는 걸까요? 아버지가 까닭을 말해 줬는데… 그 말이 생각 안 나요.'] },
  h8b: { by: 'h8', need: 6, lv: 27, t: '얼음 밑의 목소리', d: '설원의 언 못 둘레에서 얼음 구슬 3개를 찾는다.', g: { k: 'find', z: 'snow', n: 3, it: '얼음 구슬', c: '#1fa9cc', near: 1 }, r: { gold: 1500, honey: 3 }, song: 8,
    ask: ['설원의 언 못에는 옛 목소리가 얼어 있대요. 아버지가 마지막으로 낚시를 간 곳도 거기예요.', '못가의 얼음 구슬을 세 개만 가져다줄래요? 녹이면… 들을 수 있을지도 몰라요.'], wait: ['설원 남쪽의 언 못이에요. 얼음 구슬은 물빛으로 빛나요.'], end: ['쉿, 들려요. …여울아. 낚는 건 잡으려는 게 아니란다. 잘 지내느냐고 묻는 거지. 줄 끝에서 톡톡, 하고 대답이 오잖니.', '아버지 목소리예요. 네 강을 다 따라가 보고 꼭 돌아오겠다고 했어요. 그래서 내가 여기서 기다리고 있었던 거예요.', '강을 건널 때마다 부르던 노래예요. 이제 안 잊을 거예요.'] },
  /* 공룡 우리의 모루: 알과 각성을 알려 준다 */
  r_a: { by: 'ranch', need: 3, lv: 8, t: '모루의 둥지', d: '붉은열매 6개를 가져다준다.', g: { k: 'bring', it: 'berry', n: 6 }, r: { gold: 250, egg: 5 },
    ask: ['쉿, 조용히! 어미를 잃은 알을 하나 주웠는데, 우리는 너무 시끄러워서 깨어나질 못해.', '둥지에 깔 붉은열매 여섯 개만 구해 줘. 그럼 이 알은 네게 맡길게. 발걸음이 고른 사람 품이 제일 좋거든.'], wait: ['붉은열매 여섯 개야. 잘 익은 걸로 부탁해!'], end: ['포근하겠다! 자, 여기 알이야. 떨어뜨리지 말고.', '함께 걷고 겨루다 보면 따뜻해질 거야. 껍질이 톡톡 울리면 공룡 메뉴에서 깨워 줘.'] },
  r_b: { by: 'ranch', need: 3, lv: 10, t: '첫 울음', d: '알을 하나 깨운다.', g: { k: 'hatch', n: 1 }, r: { gold: 400, dust: 5 },
    ask: ['알은 잘 품고 있어? 깨어나면 꼭 나한테 먼저 알려 줘. 첫 울음소리가 어땠는지 궁금하거든!'], wait: ['걷거나 이기면 따뜻해져. 공룡 메뉴에서 얼마나 자랐는지 볼 수 있어.'], end: ['삐이, 하고 울었다고? 아아, 직접 들었어야 했는데!', '이건 알껍데기에 남은 달빛가루야. 달이 깨질 때 온 세상에 조금씩 내려앉은 거지. 모아 두면 쓸 데가 있어.'] },
  r_c: { by: 'ranch', need: 4, lv: 15, t: '둘이서 하나', d: '공룡 우리에서 두 마리를 짝지어 알을 얻는다.', g: { k: 'breed', n: 1 }, r: { gold: 900, dust: 5 },
    ask: ['사이좋은 두 마리를 한 둥지에 두면 알을 낳기도 해. 새끼는 부모의 좋은 점을 닮지.', '종이 달라도 괜찮아. 그럴 땐 다른 쪽 부모의 기술을 물려받기도 하거든. 한번 해 볼래?'], wait: ['여기서 "짝지어 알 얻기"를 누르면 돼. 둘 다 Lv 10은 넘어야 해.'], end: ['벌써 둘이 알을 번갈아 품고 있네. 보기 좋다.', '좋은 부모에서 좋은 새끼가, 그 새끼에서 또 더 좋은 새끼가 나와. 서두르지 말고 오래오래 봐.'] },
  r_d: { by: 'ranch', need: 4, lv: 18, t: '달빛을 품은 등', d: '공룡을 한 번 각성시킨다.', g: { k: 'awake', n: 1 }, r: { gold: 1200, dust: 8 },
    ask: ['달빛가루를 등에 발라 주면 공룡이 옛날 힘을 떠올린대. 할아버지는 그걸 각성이라고 불렀어.', 'Lv 15가 넘은 아이라면 견딜 수 있을 거야. 공룡의 상세 화면에서 할 수 있어.'], wait: ['가루가 모자라면 산지나 설원에서 겨뤄 봐. 공룡 가방의 공룡을 고향으로 놓아주어도 조금 남기고 가.'], end: ['와, 등에서 빛이 피어오르잖아! 달이 아직 하나였을 땐 모두 저런 모습이었대.', '세 번까지 떠올릴 수 있다더라. 끝까지 간 아이를 나도 꼭 한번 보고 싶어.'] },
  /* 신관 달무리 */
  p_a: { by: 'priest', need: 4, lv: 13, t: '빈 그릇', d: '촌장 해오름에게 신전의 그릇에 대해 묻는다.', g: { k: 'talk', npc: 'chief', n: 1 }, r: { gold: 400, honey: 1 },
    ask: ['첫 조각이 돌아왔군요. 그릇이 희미하게 울렸습니다.', '그런데 이 그릇에는 무언가를 새겼다가 지운 자국이 있어요. 촌장님은 아실까요? 여쭈어봐 주세요.'], wait: ['촌장님은 달지기나무 앞에 계십니다.'],
    say: ['신전의 그릇이라… 지운 자국이 있다고? 그건 지운 게 아니라 잊힌 것이란다.', '이름을 새긴 자리지. 온 마을이 그 이름을 잊는 바람에 글자도 함께 사라진 게야.', '누구의 이름이냐고? 허허, 그걸 기억하면 내가 이러고 있겠느냐. 다만 이 나무 앞에 서면 늘 고맙다는 말이 먼저 나오더구나.'], end: ['잊힌 이름… 그렇다면 기억이 돌아오면 글자도 돌아오겠군요.', '주민들이 저마다 노래 한 줄씩을 떠올리고 있다고 들었어요. 어쩌면 그 노래가 이름을 부르는 노래일지도 모릅니다.'] },
  p_b: { by: 'priest', need: 8, lv: 38, t: '눈보라 속의 빛', d: '설원에서 공룡을 8마리 이긴다.', g: { k: 'win', z: 'snow', n: 8 }, r: { gold: 5000, revive: 4 }, song: 9,
    ask: ['달은 돌아왔지만 그릇의 글자는 아직 흐립니다. 설원 깊은 곳에 빛의 부스러기가 남아 있는 것 같아요.', '그곳의 공룡들과 여덟 번 겨루어 주세요. 겨룰 때마다 부스러기가 당신의 피리로 모일 거예요.'], wait: ['설원의 공룡 여덟입니다. 서두르지 않아도 됩니다. 달은 이제 거기 있으니까요.'], end: ['피리를 그릇 위에 대어 보세요. …보이나요? 당신의 피리, 뼈가 아니라 깃대로 만든 것이었어요. 아주 큰 새의.', '달지기는 마지막 숨으로 나무가 되기 전에, 제 깃 하나를 뽑아 아이에게 주었던 거예요.', '그릇에 마지막 한 줄이 떠올랐습니다. 이건 달지기가 우리에게 남긴 말이에요.'] }
};
/** 자장가 열 줄. 순서대로 번호가 REQ 의 song 과 이어진다 */
const SONG = ['흙으로 빚은 둥근 밤아', '하얀 실로 너를 덮고', '별 하나에 이름 하나', '씨앗처럼 잠들거라', '바람이 먼저 노래하면', '따뜻한 김이 피어오르고', '작은 문은 늘 열려 있으니', '큰 아이도 작은 아이도', '네 강물 따라 돌아오렴', '내 이름은 잊어도, 노래는 남으리'];
/** 우두머리의 빛을 거둔 뒤의 장면 */
const LORDSAY = [
  [['달조각', '알로사우란의 눈에서 차가운 빛이 빠져나와 맑은 조각이 되었다. 거친 숨이 천천히 잦아든다.'], ['알로사우란의 기억', '…뜨거웠어. 그래도 삼키고 있었어. 놓치면 안 된다고, 누가 그랬거든. 그게 누구였지?'], ['달조각', '기억을 되찾은 공룡이 당신 곁으로 다가온다. 북쪽 산에서 불꽃 같은 빛이 대답하듯 깜박였다.']],
  [['달조각', '티라노사르의 입에서 불꽃 대신 하얀 김이 흘러나왔다. 두 번째 조각이 당신의 손에 내려앉는다.'], ['티라노사르의 기억', '노래를 기다렸다. 겨울이 몇 번이나 지나갔는지 모른다. 네 피리는… 그분의 소리를 닮았구나.'], ['달조각', '커다란 머리가 조심스레 당신의 어깨에 닿는다. 멀리 설원에서 마지막 빛이 시리게 떨고 있다.']],
  [['달조각', '아크로칸토스를 덮은 얼음이 갈라지고, 그 안에서 마지막 조각이 떠올랐다.'], ['아크로칸토스의 기억', '셋이서 약속했지. 하나는 들에, 하나는 산에, 하나는 눈 속에. 아이가 올 때까지 잊어도 좋으니 놓지는 말자고.'], ['달조각', '세 조각이 서로를 알아보고 울린다. 기억을 되찾은 공룡이 당신 곁에 나란히 선다.']]
];
const ENDSAY = [['달지기나무', '세 조각이 하늘로 돌아가 다시 둥근 달이 되었다. 사람과 공룡이 같은 꿈을 꾸던 밤이, 마을에 돌아왔다.'], ['달지기나무', '그런데 달빛 아래 나무는 아직 말이 없다. 무언가 하나, 돌아오지 않은 것이 있는 것 같다. 신전의 신관에게 물어보자.']];
/** 달이 돌아온 뒤 신관의 이야기 */
const PRIESTSAY = ['오셨군요. 달이 돌아왔는데도 나무가 눈을 뜨지 않아 걱정하셨지요?', '달지기는 제 이름을 노래에 실어 두고 잠들었어요. 마을 사람 모두가 한 줄씩 나누어 간직하도록요. 달이 깨지던 밤, 그 노래도 함께 흩어진 거예요.', '주민들의 부탁을 들어주세요. 잊은 기억이 돌아오면 자장가도 한 줄씩 돌아올 겁니다. 열 줄이 모이는 날, 이 그릇에 이름이 떠오를 거예요.'];
/** 자장가를 모두 모은 뒤의 결말 */
const FINALSAY = [['달지기나무', '도예가가 첫 줄을 부르고, 직조공이 이어받는다. 별지기와 농부가, 악사와 요리사가, 목수와 이야기꾼과 어부가 한 줄씩.'], ['달지기나무', '마을의 공룡들이 낮은 소리로 뒤를 받는다. 마지막 줄은 당신의 피리가 맡는다.'], ['신관 달무리', '그릇에 글자가 떠오릅니다. 달을 품은 이… “달품”. 달지기의 이름은 달품이었어요!'], ['달지기나무', '천 년 만에 이름을 불린 나무가 천천히 눈을 뜬다. 그리고 아주 오래된 목소리로 말한다.'], ['달품', '…다녀왔구나, 얘야. 모두 데리고 와 주었구나.'], ['달품', '이제 내가 노래할 차례란다. 너는 걸어가렴. 네 강이 흐르는 곳이면 어디든, 이 노래가 따라갈 테니.']];

const Story = {
  marks: {}, spots: [], M: null,
  doneN: p => p.rd.reduce((n, id) => n + (REQ[id].song === undefined ? 0 : 1), 0),
  chain: npc => Object.keys(REQ).filter(id => REQ[id].by === npc),
  /** 그 사람에게 남은 첫 부탁. 아직 때가 아니면 null */
  next(p, npc) { for (const id of this.chain(npc)) if (!p.rd.includes(id)) return p.req[id] !== undefined || p.quest >= REQ[id].need ? id : null; return null; },
  bits: v => { let n = 0; for (; v; v >>= 1) n += v & 1; return n; },
  have(p, id) { const g = REQ[id].g, v = p.req[id] || 0; return Math.min(g.n, g.k === 'bring' ? p.bag[g.it] || 0 : g.k === 'with' ? +p.team.some(d => d.sp === g.sp) : g.k === 'find' ? this.bits(v) : v); },
  full(p, id) { return this.have(p, id) >= REQ[id].g.n; },
  shop: npc => SHOPS.some(s => s.id === npc),
  who(npc) { return npc === 'priest' ? PRIEST : npc === 'chief' ? CHIEF : npc[0] === 'h' && npc.length === 2 ? { n: FOLK[npc[1]].n.replace('의 집', '') + ' ' + FOLK[npc[1]].who } : SHOPS.find(s => s.id === npc); },
  door: npc => npc === 'priest' ? 'in_temple' : npc === 'chief' ? 'in_tree' : 'in_' + npc,
  /** 머리 위 표시: ? 끝낼 수 있음, ! 새 부탁, 말할 상대. 화면을 갱신할 때 한 번만 계산한다 */
  refresh() {
    const p = Game.p, m = this.marks = {}; if (!p) return; if (p.trk && p.req[p.trk] === undefined) p.trk = '';
    for (const id in REQ) { const by = REQ[id].by; if (!m[by] && this.next(p, by) === id && p.stats.talk) m[by] = p.req[id] === undefined ? '!' : this.full(p, id) ? '?' : ''; }
    for (const id in p.req) { const g = REQ[id].g; if (g.k === 'talk' && !p.req[id]) m[g.npc] = '!'; } if (QUESTS[p.quest]?.k === 'priest') m.priest = '!';
  },
  mark(npc) { const k = this.marks[npc]; return k ? `<i class="mk ${k === '?' ? 'fin' : ''}">${k}</i>` : ''; },
  /** 화면 위에 띄울 임무: 따라가는 부탁이 있으면 그것, 없으면 큰 임무 */
  tracked() { const p = Game.p, id = p.trk; if (id && p.req[id] !== undefined) return { id, t: REQ[id].t, n: REQ[id].g.n, have: this.have(p, id), fin: this.full(p, id) }; const q = QUESTS[p.quest]; return q ? { t: q.t, n: q.n, have: Math.min(q.n, Game.qProg()) } : null; },
  /** 여러 장의 대사를 차례로 보여 준다 */
  tell(npc, L, fn) { let i = 0; const go = () => { if (i >= L.length) return fn && fn(); const s = L[i++], a = Array.isArray(s); UI.talk(a ? s[0] : npc.n, a ? s[1] : s, go, a ? null : npc, i < L.length); }; go(); },
  /** 사람에게 말을 걸었을 때. 부탁과 관계없으면 false */
  interact(n) {
    const p = Game.p, s = n.s; if (!p.stats.talk) return false;
    for (const id in p.req) { const q = REQ[id]; if (q.g.k === 'talk' && q.g.npc === s.id && !p.req[id]) { this.tell(s, q.say, () => { p.req[id] = 1; this.step(id); }); return true; } }
    if (s.id === 'priest' && QUESTS[p.quest]?.k === 'priest') { this.tell(s, PRIESTSAY, () => { p.priest = 1; Game.checkQuest(); UI.hud(); Game.save(); }); return true; }
    const id = this.next(p, s.id), after = this.shop(s.id) ? () => UI.shop(s) : undefined; if (!id) return false; const q = REQ[id];
    if (p.req[id] === undefined) this.tell(s, q.ask, () => UI.ask(`${q.t}\n${q.d}\n권장 Lv ${q.lv}`, '들어주기', '나중에', () => this.take(id), after));
    else if (this.full(p, id)) this.tell(s, q.end, () => this.finish(id)); else this.tell(s, q.wait, after); return true;
  },
  take(id) { const p = Game.p; if (p.req[id] !== undefined || p.rd.includes(id)) return; p.req[id] = 0; p.trk = id; Snd.play('buff'); UI.toast('부탁을 받았습니다: ' + REQ[id].t); if (this.full(p, id)) this.step(id); this.place(); UI.hud(); Game.save(); },
  finish(id) {
    const p = Game.p, q = REQ[id]; if (p.req[id] === undefined || !this.full(p, id)) return; if (q.g.k === 'bring') p.bag[q.g.it] -= q.g.n; delete p.req[id]; p.rd.push(id); if (p.trk === id) p.trk = '';
    const t = Game.give(q.r), x = Math.round(needExp(q.lv) * .5), up = gainExp(p, x); if (up) { p.free += up * 2; p.hp = heroStat(p).hp; } let ups = up; for (const d of p.team) if (d.hp > 0 && gainExp(d, x)) { d.hp = dinoStat(d).hp; ups++; }
    Snd.play('up'); UI.toast(`부탁 완료: ${q.t}`); UI.toast(`보상 경험치 ${num(x)}, ${t}`); if (ups) UI.toast(up ? `레벨이 올랐습니다. Lv ${p.lv}` : '공룡의 레벨이 올랐습니다');
    const end = () => { Game.checkQuest(); UI.hud(); Game.save(); }; if (Game.pc) FX.rise([Game.pc.x, Game.pc.y + .2, Game.pc.z], '#ffe08a', 24); UI.hud(); Game.save();
    if (q.song === undefined) end(); else this.tell(null, [['되찾은 자장가', `♪ ${SONG[q.song]} ♪`], ['되찾은 자장가', `자장가 ${this.doneN(p)}줄째를 되찾았다. 임무 화면에서 언제든 다시 볼 수 있다.`]], end);
  },
  /** 할 일이 하나 진행됐을 때 */
  step(id) { const p = Game.p, q = REQ[id]; if (this.full(p, id)) { UI.toast(`${q.t}: ${this.who(q.by).n}에게 돌아가세요`); Snd.play('up'); UI.buzz(20); } else UI.toast(`${q.t} ${this.have(p, id)} / ${q.g.n}`); UI.hud(); Game.save(); },
  /** k: win 이나 tame, list: 이긴 공룡 번호, z: 지역 */
  on(k, z, list) { const p = Game.p; for (const id in p.req) { const g = REQ[id].g; if (g.k !== k || (g.z && g.z !== z) || this.full(p, id)) continue; const n = list.filter(s => !g.e || SP[s].e === g.e).length; if (n) { p.req[id] = Math.min(g.n, p.req[id] + n); this.step(id); } } },
  /* ---- 찾을 물건 ---- 자리는 부탁 번호로 정해지므로 다시 와도 같은 곳에 있다 */
  place() {
    this.spots.length = 0; const p = Game.p, Z = World.Z; if (!p || !Z || Z.town) return;
    for (const id in p.req) { const g = REQ[id].g; if (g.k !== 'find' || g.z !== Z.id) continue; let s = 7; for (const c of id) s = s * 31 + c.charCodeAt(0) | 0; const L = []; let i = 0;
      while (L.length < g.n && i < 6000) { const a = hash2(s, i * 2), b = hash2(s, i * 2 + 1), ease = 1 - i++ / 6000; let x, z; if (g.near) { const d = Z.pond[2] + 1 + a * (9 + (1 - ease) * 14), t = b * TAU; x = Z.pond[0] + Math.cos(t) * d; z = Z.pond[1] + Math.sin(t) * d; } else { x = (a * 2 - 1) * (Z.half - 14); z = (b * 2 - 1) * (Z.half - 14); }
        if (!World.open(x, z) || dist2(x, z, Z.lord.x, Z.lord.z) < 16 || Z.exits.some(e => dist2(x, z, e.x, e.z) < 14) || L.some(q => dist2(x, z, q.x, q.z) < (g.near ? 9 : 26) * ease)) continue; L.push({ id, i: L.length, x, z, y: groundH(Z, x, z), it: g.it, c: g.c, m: M4.id(), rgb: C(g.c) }); }
      for (const q of L) if (!(p.req[id] >> q.i & 1)) this.spots.push(q); }
    /* 물건마다 정한 색으로 한 번만 만든다. 지역을 옮길 때 World.dispose 가 치운다 */
    for (const q of this.spots) if (!World.gems[q.c]) { const g = new Geo(), lt = mix(q.c, '#ffffff', .15); g.mat('smooth', () => { for (const [x, z, h, w] of [[0, 0, .82, .27], [.36, .1, .42, .13], [-.26, .28, .36, .12], [-.12, -.34, .46, .13]]) g.loft([[x, 0, z, .02, .02], [x, h * .42, z, w, w], [x, h, z, .015, .015]], 6, lt, 2); }); g.ball([0, .36, 0], [.31, .31, .31], q.c, 10, -.75); World.gems[q.c] = g.mesh(); }
  },
  /** 매 프레임: 물건을 그리고, 닿으면 줍는다. 이름표 번호를 돌려준다 */
  draw(dt, P, tag, lock) {
    for (let i = 0; i < this.spots.length; i++) { const q = this.spots[i], d = dist2(P.x, P.z, q.x, q.z); if (d > 48) continue; M4.compose(q.m, q.x, q.y + .35 + Math.sin(Game.t * 2 + q.i) * .1, q.z, 0, Game.t * 1.2 + q.i, 0, 1.25, 1.25, 1.25); R.draw(World.gems[q.c], q.m, null, 0, d < 20); if (Math.random() < dt * 9) FX.emit(q.x + rand(-.3, .3), q.y + rand(.2, .9), q.z + rand(-.3, .3), 0, rand(.8, 1.8), 0, q.rgb, rand(.08, .16), 1.2); if (d < 30) UI.label(tag++, q.x, q.y + 1.75, q.z, `<em>${q.it}</em>`, 'npc hot');
      if (d < 1.7 && !lock) { this.spots.splice(i--, 1); const p = Game.p; if (p.req[q.id] === undefined) continue; p.req[q.id] |= 1 << q.i; Snd.play('jar'); FX.burst([q.x, q.y + .5, q.z], q.c, 26, 3, .15); if (Game.route && Game.route.spot) Game.route = null; this.step(q.id); } } return tag;
  },
  /* ---- 길 안내 ---- */
  walkNpc(npc) { Game.dest = npc; const at = Game.npcs.find(n => n.s.id === npc); if (at) return Game.walkTo(at.x, at.z, { npc }); if (World.id !== 'village') return Game.toZone('village'); const to = this.door(npc), e = World.doors.find(d => d.to === to); if (e) { Game.guide = true; Game.walkTo(e.x, e.z, { door: to, keep: true }); } },
  /** 문 위에 띄울 표시. 가게 주인과 촌장은 밖에 서 있으므로 집과 신전만 */
  doorMark(to) { return to === 'in_temple' ? this.mark('priest') : to[3] === 'h' && to.length === 5 ? this.mark(to.slice(3)) : ''; },
  hunt(z, ok) { if (World.id !== z) return Game.toZone(z); const P = Game.pc, w = Game.wild.filter(w => !w.lord && ok(SP[w.sp])).sort((a, b) => (a.lv > Game.p.lv + 6) - (b.lv > Game.p.lv + 6) || dist2(a.x, a.z, P.x, P.z) - dist2(b.x, b.z, P.x, P.z))[0]; if (w) Game.walkTo(w.x, w.z, { w }); else UI.toast('조금 더 둘러보면 공룡이 나타납니다'); },
  /** 부탁을 따라갈 때 갈 곳 */
  go(id) {
    const p = Game.p, q = REQ[id], g = q.g, P = Game.pc, near = L => L.sort((a, b) => dist2(a.x, a.z, P.x, P.z) - dist2(b.x, b.z, P.x, P.z))[0]; if (this.full(p, id)) return this.walkNpc(q.by); if (g.k === 'talk') return this.walkNpc(g.npc);
    if (g.k === 'bring') { UI.toast(`${ITEMS[g.it].n}은 잡화 상점에 있습니다`); return this.walkNpc('general'); } if (g.k === 'with') { UI.toast('공룡 가방에서 데려올 수 있습니다'); return UI.acts.box(); }
    if (g.k === 'hatch') return this.goEgg(); if (g.k === 'awake') return UI.menu('team'); if (g.k === 'breed') return this.walkNpc('ranch'); if (World.id !== g.z) return Game.toZone(g.z); if (g.k === 'win' || g.k === 'tame') return this.hunt(g.z, s => !g.e || s.e === g.e);
    const s = near(g.k === 'jar' ? (World.loot || []).filter(l => l.t <= 0) : this.spots.filter(s => s.id === id)); if (s) Game.walkTo(s.x, s.z, { spot: 1 }); else UI.toast('조금 뒤에 다시 찾아보세요');
  },
  goEgg() { const L = Game.p.eggs; return L.some(e => !e.w) ? UI.menu('team') : UI.toast(L.length ? '함께 걷거나 이기면 알이 따뜻해집니다' : '알은 전투에서 얻거나 공룡 우리에서 짝지어 얻습니다'); },
  /** 자장가를 모으는 임무: 되찾을 수 있는 노래를 가진 사람에게 간다 */
  goSong() { const p = Game.p, L = Object.keys(REQ).filter(id => !p.rd.includes(id) && this.next(p, REQ[id].by) === id), on = L.find(id => p.req[id] !== undefined); if (on) { p.trk = on; UI.hud(); return this.go(on); } if (L[0]) return this.walkNpc(REQ[L[0]].by); UI.toast('지금은 부탁이 있는 주민이 없습니다'); },
  /* ---- 임무 화면 ---- */
  html() {
    const p = Game.p, on = Object.keys(p.req), q = QUESTS[p.quest], row = (i, t, s, b, c = '') => `<div class="row ${c}">${ic(i)}<span><b>${t}</b><small>${s}</small></span>${b}</div>`, go = (a, v, t = '이동', c = 'pri') => `<button data-a="${a}" data-v="${v}" class="${c}">${t}</button>`;
    let h = `<h3>큰 임무 <small>${p.quest}/${QUESTS.length}</small></h3>${q ? row('flag', q.t, `${q.d} (${Math.min(q.n, Game.qProg())}/${q.n})`, go('questGo', ''), p.trk ? '' : 'ok') : row('check', '모든 큰 임무를 마쳤습니다', '달품의 노래가 어디든 함께합니다', '')}`;
    h += `<h3>주민의 부탁 <small>${p.rd.length}/${Object.keys(REQ).length}</small></h3>` + on.map(id => { const r = REQ[id], f = this.full(p, id); return row(f ? 'check' : 'talk', r.t, `${f ? this.who(r.by).n + '에게 돌아가 이야기한다.' : r.d + ` (${this.have(p, id)}/${r.g.n})`}`, go('reqGo', id), p.trk === id ? 'ok' : ''); }).join('');
    const L = []; for (const id in REQ) if (p.req[id] === undefined && this.next(p, REQ[id].by) === id && p.stats.talk) L.push(id); h += L.map(id => row('home', this.who(REQ[id].by).n, `부탁이 있어 보입니다. 권장 Lv ${REQ[id].lv}`, go('npcGo', REQ[id].by, '만나기', ''))).join('') || (on.length ? '' : `<p class="hint">${p.rd.length === Object.keys(REQ).length ? '모든 부탁을 들어주었습니다.' : '큰 임무를 진행하면 새로운 부탁이 생깁니다.'}</p>`);
    const S = new Set(p.rd.map(id => REQ[id].song)); h += `<h3>달지기의 자장가 <small>${this.doneN(p)}/${SONG.length}</small></h3><div class="song">${SONG.map((s, i) => S.has(i) ? `<p>${s}</p>` : '').join('')}${S.size < SONG.length ? `<p class="no">${S.size ? `아직 ${SONG.length - S.size}구절이 비어 있습니다` : '주민의 부탁을 들어주면 노랫말이 한 구절씩 모입니다'}</p>` : ''}</div>`;
    if (p.quest) h += `<h3>지나온 길</h3>` + QUESTS.slice(0, p.quest).map(q => row('check', q.t, q.d, '', 'dim')).join(''); return h;
  }
};
