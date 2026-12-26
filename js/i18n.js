import { LANGUAGES, deviceLanguage } from './languages.js';
import { read, save } from './save.js';
export { LANGUAGES };
export const gameTitle = 'Popeye Lander';
// play, level, pause, resume, menu, end, reward, success, best, fuel,
// language, retry, next, boost, score, tutorial, unavailable, crash, thrust
const data = {
  en: 'Play|Level|Paused|Resume|Menu|Game over|+1 Life|Landed!|Best|Fuel|Language|Retry|Next|Double fuel bonus|Score|Tap thrust to slow down. Land with all three gauges green.|Ad unavailable|Crash|Thrust',
  tr: 'Oyna|Bölüm|Duraklatıldı|Devam|Menü|Oyun bitti|+1 Can|İniş başarılı!|Rekor|Yakıt|Dil|Tekrar|İleri|Çift yakıt bonusu|Skor|Kısa itişlerle yavaşla. Üç gösterge de yeşilken in.|Reklam hazır değil|Kaza|İtiş',
  es: 'Jugar|Nivel|Pausa|Seguir|Menú|Fin del juego|+1 Vida|¡Aterrizaje!|Récord|Combustible|Idioma|Reintentar|Siguiente|Doble bono de combustible|Puntos|Frena con impulsos cortos. Aterriza con los tres indicadores en verde.|Anuncio no disponible|Choque|Impulso',
  hi: 'खेलें|स्तर|विराम|जारी रखें|मेनू|खेल खत्म|+1 जीवन|सफल लैंडिंग!|रिकॉर्ड|ईंधन|भाषा|फिर खेलें|आगे|दोगुना ईंधन बोनस|स्कोर|थोड़ा जोर देकर गति घटाएँ। तीनों संकेत हरे हों तब उतरें।|विज्ञापन उपलब्ध नहीं|दुर्घटना|जोर',
  pt: 'Jogar|Fase|Pausa|Continuar|Menu|Fim de jogo|+1 Vida|Pousou!|Recorde|Combustível|Idioma|Tentar de novo|Avançar|Bônus de combustível em dobro|Pontos|Use impulsos curtos. Pouse com os três indicadores verdes.|Anúncio indisponível|Colisão|Impulso',
  fil: 'Maglaro|Antas|Pahinga|Tuloy|Menu|Tapos na|+1 Buhay|Nakalapag!|Rekord|Gasolina|Wika|Ulitin|Susunod|Dobleng bonus sa gasolina|Iskor|Pitik-pitikin ang tulak. Lumapag kapag berde ang tatlong panukat.|Walang ad|Bumagsak|Tulak',
  id: 'Main|Level|Jeda|Lanjut|Menu|Permainan usai|+1 Nyawa|Mendarat!|Rekor|Bahan bakar|Bahasa|Ulangi|Berikutnya|Bonus bahan bakar ganda|Skor|Ketuk dorong untuk melambat. Mendarat saat ketiga indikator hijau.|Iklan tidak tersedia|Tabrakan|Dorong',
  ru: 'Играть|Уровень|Пауза|Далее|Меню|Игра окончена|+1 Жизнь|Посадка!|Рекорд|Топливо|Язык|Заново|Дальше|Двойной бонус за топливо|Счёт|Тормози короткими импульсами. Садись, когда все три индикатора зелёные.|Нет рекламы|Авария|Тяга',
  ko: '시작|단계|일시 정지|계속|메뉴|게임 종료|생명 +1|착륙 성공!|최고|연료|언어|다시 시작|다음|연료 보너스 두 배|점수|짧게 눌러 감속하세요. 표시등이 모두 초록색일 때 착륙하세요.|광고 없음|충돌|추진',
  ms: 'Main|Tahap|Jeda|Sambung|Menu|Tamat|+1 Nyawa|Mendarat!|Rekod|Bahan api|Bahasa|Cuba lagi|Seterusnya|Bonus bahan api berganda|Skor|Tekan tujahan sekejap untuk perlahan. Mendarat apabila tiga penunjuk hijau.|Tiada iklan|Terhempas|Tujahan',
  it: 'Gioca|Livello|Pausa|Riprendi|Menu|Partita finita|+1 Vita|Atterraggio!|Record|Carburante|Lingua|Riprova|Avanti|Bonus carburante doppio|Punti|Rallenta con brevi spinte. Atterra con tutti e tre gli indicatori verdi.|Pubblicità non disponibile|Schianto|Spinta',
  de: 'Spielen|Level|Pause|Weiter|Menü|Spiel vorbei|+1 Leben|Gelandet!|Rekord|Treibstoff|Sprache|Neustart|Weiter|Doppelter Treibstoffbonus|Punkte|Mit kurzen Schüben bremsen. Lande bei drei grünen Anzeigen.|Keine Werbung verfügbar|Absturz|Schub',
  fr: 'Jouer|Niveau|Pause|Reprendre|Menu|Partie terminée|+1 Vie|Atterrissage !|Record|Carburant|Langue|Rejouer|Suite|Bonus de carburant doublé|Score|Freine par petites poussées. Atterris avec les trois voyants verts.|Pub indisponible|Accident|Poussée',
  ar: 'العب|مرحلة|توقف مؤقت|متابعة|القائمة|انتهت اللعبة|حياة إضافية|هبوط ناجح!|الأفضل|الوقود|اللغة|إعادة|التالي|مضاعفة مكافأة الوقود|النقاط|خفف السرعة بدفعات قصيرة. اهبط عندما تصبح المؤشرات الثلاثة خضراء.|الإعلان غير متاح|تحطم|دفع',
  ur: 'کھیلیں|مرحلہ|وقفہ|جاری رکھیں|مینو|کھیل ختم|ایک اضافی جان|کامیاب لینڈنگ!|ریکارڈ|ایندھن|زبان|دوبارہ|اگلا|ایندھن کا دوگنا بونس|اسکور|چھوٹے دھکوں سے رفتار کم کریں۔ تینوں اشارے سبز ہوں تو اتریں۔|اشتہار دستیاب نہیں|حادثہ|دھکا',
  ja: 'プレイ|ステージ|一時停止|再開|メニュー|ゲーム終了|残機 +1|着陸成功！|最高|燃料|言語|再挑戦|次へ|燃料ボーナス2倍|スコア|短く噴射して減速。3つの表示が緑になったら着陸しよう。|広告なし|墜落|噴射',
};
let lang;
export function select(k) {
  lang = LANGUAGES.find((l) => l.code === k) || LANGUAGES[0];
  document.documentElement.lang = lang.code;
  document.documentElement.dir = lang.rtl ? 'rtl' : 'ltr';
  save('lang', lang.code);
}
select(read('lang', deviceLanguage()));
export const current = () => lang;
const rows = Object.fromEntries(
  Object.entries(data).map(([k, v]) => [k, v.split('|')]),
);
export const t = (i) => rows[lang.code][i];
