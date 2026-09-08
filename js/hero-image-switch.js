/* ============================================================
   hero-image-switch.js
   ★ キービジュアル(hero-visual-frame)は、ページを開くたびに
     js/hero-images-data.js の HERO_IMAGES からランダムに選んだ画像を
     最初に表示する(index.html内のsrcは初期表示直後に上書きされる)。
     さらにクリックすると、その時とは別の画像へフェードしながら切り替わる。
     画像の中身・枚数・大きさ(scale)・縦位置(offsetY)は
     hero-images-data.js を編集してください(このファイルは触らなくてOK)。
   ============================================================ */

function setupHeroImageSwitch() {
  const frame = document.querySelector(".hero-visual-frame");
  const img = frame?.querySelector("img");
  if (!frame || !img || typeof HERO_IMAGES === "undefined" || HERO_IMAGES.length < 2) return;

  // ★ ページを開いた直後、まだ一度も読み込んでいない画像へ初めて切り替えると、
  //   ダウンロードのラグでフェードイン後も一瞬空白 → 表示が遅れて hover の
  //   拡大と重なって見えることがあった。表示してすぐ裏側で全画像を先読みして
  //   おくことで、クリック時にはブラウザキャッシュから即表示できるようにする。
  HERO_IMAGES.forEach((item) => {
    new Image().src = item.src;
  });

  // ★ 画像ごとの大きさ(--hero-img-scale)・縦位置(--hero-img-offset-y)を
  //   枠(.hero-visual-frame)側に設定する(大きさを枠ごと拡大しないと、枠の
  //   大きさが変わらず画像だけはみ出て見切れてしまうため。page-home.css参照)。
  //   この変化自体はアニメーションさせたくないので、一瞬だけ transition を
  //   止めてから値を変更し、直後に戻している。
  function applyImageStyle(item) {
    frame.style.transition = "none";
    frame.style.setProperty("--hero-img-scale", item.scale ?? 1);
    frame.style.setProperty("--hero-img-offset-y", item.offsetY ?? "2vh");
    void frame.offsetWidth; // 強制リフロー: transition:noneの間に変更を確定させる
    frame.style.transition = "";
  }

  // ★ ロードするたびに最初の画像もランダムに選ぶ。main(.hero-visual)はページ表示演出で
  //   まだマスクされて見えていないタイミングなので、ここで即座に差し替えても
  //   HTML内の元画像(hero.png)がちらつくことはない。
  let currentIndex = Math.floor(Math.random() * HERO_IMAGES.length);
  const first = HERO_IMAGES[currentIndex];
  img.src = first.src;
  img.alt = first.alt || "";
  applyImageStyle(first);

  frame.addEventListener("click", () => {
    // ★ 今と同じ画像が連続で選ばれないよう、現在の画像を除いた中からランダムに選ぶ
    const candidates = HERO_IMAGES.map((_, i) => i).filter((i) => i !== currentIndex);
    currentIndex = candidates[Math.floor(Math.random() * candidates.length)];
    const next = HERO_IMAGES[currentIndex];

    // ★ クリック直後は :active(縮小)から :hover(拡大)へ戻るアニメーションが走る。
    //   これが前の画像のフェードアウトと重なると「消えていく画像が拡大される」
    //   ように見えてチラつくため、切り替えが終わるまで hover/active の拡大を止める。
    frame.style.setProperty("--hero-hover-scale", 1);

    img.classList.add("is-fading");

    // ★ 先読み(上のHERO_IMAGES.forEach)が万一間に合っていない場合の保険として、
    //   フェードアウトの時間(180ms)だけでなく、次の画像が実際に読み込み終わる
    //   のも待ってから表示を切り替える。読み込みが180msより長引いても、その間は
    //   ずっと透明(is-fading)なままなので、途中経過が見えることはない。
    const nextImg = new Image();
    nextImg.src = next.src;
    const loaded = nextImg.decode ? nextImg.decode().catch(() => {}) : Promise.resolve();
    const minFadeOut = new Promise((resolve) => window.setTimeout(resolve, 180));

    Promise.all([loaded, minFadeOut]).then(() => {
      img.src = next.src;
      img.alt = next.alt || "";
      applyImageStyle(next);
      img.classList.remove("is-fading");
      window.setTimeout(() => frame.style.removeProperty("--hero-hover-scale"), 180);
    });
  });
}
