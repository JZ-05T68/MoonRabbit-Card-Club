// 只负责视图、音效与调度。游戏状态的所有变更统一经过 engine.js。
(() => {
  "use strict";
  // 商店与祝福的原创矢量图标。每次调用只生成用到的色带，并为它们分配独立 ID。
  const shopArt = (() => {
    "use strict";
    const ink = "#361b3b", cream = "#fff6c7", white = "#fffef3";
    const palette = {
      gold: ["#fff599","#ffca45","#ed722d"],
      rose: ["#ff9d88","#ff4e65","#a61547"],
      sea: ["#98ffe9","#19dacc","#176da8"],
      leaf: ["#e1ff7d","#79db5d","#187763"],
      iris: ["#dbbaff","#8756e4","#452381"],
      night: ["#6866b2","#37346d","#211737"],
      paper: ["#ffffff","#fff0cb","#f9ba6b"],
      sky: ["#c1ebff","#62b8ee","#2a508e"],
      halo: ["#ffaebd","#ffdb70","#7ff9c2","#7fdcff","#b698ff","#ff90de"]
    };
    const suits = {
      heart:"M0 10C-6 5-11 0-11-5C-11-11-3-13 0-7C3-13 11-11 11-5Q11 1 0 10Z",
      spade:"M0-11C-5-5-11-2-11 3Q-10 11-2 6L-5 11H5L2 6Q10 11 11 3C11-2 5-5 0-11Z",
      club:"M-4-2A5.8 5.8 0 1 1 4-2A5.8 5.8 0 1 1 2 6L5 11H-5L-2 6A5.8 5.8 0 1 1-4-2Z",
      diamond:"M0-12 9 0 0 12-9 0Z"
    };
    let serial = 0;
    return function shopArt(name) {
      const uid = "ca" + (++serial) + "-";
      const colors = new Set();
      const paint = key => {
        if (!Object.hasOwn(palette,key)) return key;
        colors.add(key);
        return "url(#"+uid+key+")";
      };
      const style = (fill,w,stroke) => 'fill="'+paint(fill)+'" stroke="'+(w?paint(stroke):"none")+'" stroke-width="'+w+'"';
      const p = (fill,d,w=0,stroke=ink) => '<path '+style(fill,w,stroke)+' d="'+d+'"/>';
      const l = (d,w=2,c=ink) => p("none",d,w,c);
      const dot = (x,y,r,c=white,w=0,s=ink) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" '+style(c,w,s)+'/>';
      const g = (t,content) => '<g transform="'+t+'">'+content+'</g>';
      const at = (x,y,k,content,a=0) => g("translate("+x+" "+y+") rotate("+a+") scale("+k+")",content);
      const flip = content => content+g("translate(100 0) scale(-1 1)",content);
      const spark = (x,y,k=1,c=cream) => at(x,y,k,p(c,"M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10"));
      const sign = (type,x,y,k,c,w=1.5) => at(x,y,k,p(c,suits[type],w));
      const diamond = (x,y,k=1,c="sea") => at(x,y,k,
        p(c,"M0-10 8 0 0 10-8 0Z",2)+p(white,"M-5 0 0-7 0-1Z")+p("#45115166","M0-1 5 0 0 7Z"));
      const wing = p("paper","M36 39Q19 39 6 29Q3 44 15 50Q8 58 21 62Q16 72 37 68L44 47Z",3.1)+
        l("M15 50Q20 54 28 54M21 62Q25 63 31 62",2,"#c27b3d")+p(white,"M9 35Q20 43 34 43L24 48Q12 45 9 35");
      const star = p("gold","M50 10Q53 10 63 34L88 38Q92 40 72 59L76 84Q75 86 50 74L26 86Q22 85 28 59L10 40Q9 37 37 34Q47 10 50 10Z",3.7)+
        p("#ff992b","M50 51 50 15 61 37 85 40 69 58 72 81 51 70 27 82 31 58 14 40 39 37Z")+
        p("#ffe556","M50 51 50 15 39 37 14 40ZM50 51 31 58 27 82ZM50 51 51 70 72 81ZM50 51 69 58 85 40Z")+
        p(cream,"M50 15 47 39 39 37ZM14 40 39 37 42 41Z")+spark(49,51,1.1);
      const bar = p("gold","M-35-9-11-18 32-11 41 8 13 20-42 10Z",3.3)+
        p("#ffed79","M-34-8-11-17 30-11 10-1Z")+p("#ffb51a","M-33-7 10-1 12 18-40 9Z")+
        p("#d96721","M12 0 31-10 39 7 15 17Z")+l("M-33-8 11-1 31-10M11-1 14 17",2.4,cream)+
        p(cream,"M-22-4-10-2-22 11-34 9Z")+p("#ffdd50","M-18 12-6-2-1-1-13 13Z")+
        p("#e99625","M-15-9-4-13 11-10 0-6Z")+l("M-15-9 0-6 11-10",1.6,cream);
      const crown = p("gold","M-21-10-9-4 0-17 9-4 21-10 16 13H-16Z",2.5)+
        p("#ff892c","M-19-7-9-1-13 7ZM19-7 9-1 13 7Z")+l("M-16 7H16",2,ink)+diamond(0,-2,.6,"rose")+
        dot(-21,-11,3,"gold",1.7)+dot(21,-11,3,"gold",1.7)+dot(0,-18,3,"gold",1.7);
      const gem = p("sea","M-30-6-17-20H17L30-6 0 22Z",3.1)+
        p("#b9fff1","M-27-7-16-18-8-7ZM-7-7 0-18 8-7Z")+
        p("#009999","M-8-6 8-6 0 20Z")+p("#7cfff1","M-27-6-8-6 0 20Z")+
        p("#1677a2","M11-5 27-5 0 20Z")+l("M-28-6H27M-16-18-8-6 0 20 8-6 17-18M-8-6 0-19 8-6",1.4,"#e4ffff");
      const card = (type,c,symbol) => p(c,"M-18-25Q-18-29-14-29H14Q18-29 18-25V25Q18 29 14 29H-14Q-18 29-18 25Z",3)+
        l("M-13-14V-23H-7M7 23H13V14",2.4,symbol)+sign(type,0,0,1.15,symbol,0);
      function pack(base,ink2,mark) {
        const seal = p("gold","M21 13 26 10 31 13 36 10 41 13 46 10 51 13 56 10 61 13 66 10 71 13 76 10 81 13 80 22H20Z",2.7)+
          l("M26 15V19M33 15V19M40 15V19M47 15V19M54 15V19M61 15V19M68 15V19M75 15V19",1.5,"#985636");
        return g("rotate(-10 50 50)",
          seal+g("translate(0 100) scale(1 -1)",seal)+
          p(base,"M20 21H80L83 76 80 79H20L17 76Z",3)+
          p("#34114e50","M71 23H78L81 76H66L73 64Z")+p("#fffefd58","M22 23H49L20 56Z")+
          l("M23 62V27H42M58 73H77V52",2,cream)+
          p(ink2,"M50 23 78 50 50 77 22 50Z",2.2,cream)+
          l("M29 50 50 30 71 50 50 70Z",1,"#fff3b183")+mark+
          spark(26,29,.65)+spark(74,70,.55))+
          spark(86,20,.85)+spark(15,75,.7)+dot(12,18,2,cream);
      }
      let art;
      switch(name) {
        case "expand":
          art = g("rotate(11 50 53)",
            p("sky","M39 21H61V32C100 43 94 93 51 93C8 93 1 45 39 32Z",3.6)+
            p("#defbff","M40 23H59V34C97 48 83 85 61 87Q28 95 20 69Q13 45 40 34Z")+
            p("sea","M20 57Q33 47 49 55Q64 61 81 51C96 87 31 106 20 67Z",2.4,"#24406a")+
            p("#37fff2","M21 56Q32 48 52 55Q67 60 80 52Q80 60 68 62Q56 64 43 60Q31 55 21 61Z")+
            l("M35 79Q52 90 68 77",3,"#7beada")+dot(36,66,3)+dot(69,69,2.6,"#64fff8")+
            dot(54,45,3.5,"#9ef6ee",1.2,"#399cbc")+dot(61,39,2,"#50bebc")+
            p("#bd6638","M39 22 36 9Q49 3 64 9L61 22Z",3)+p("#ffbb64","M38 10Q49 5 62 10Q50 15 38 10Z")+
            p("gold","M34 18Q50 21 66 18L67 26Q50 31 33 26Z",3)+
            l("M39 29Q50 39 66 31",3,"#654061")+diamond(62,36,.88,"rose")+
            l("M26 53Q29 45 37 42",4,white)+dot(25,61,2,white)+spark(54,68,1.1))+
            spark(20,26,1.1)+spark(86,37,.7)+spark(83,77,.95)+dot(25,13,2);
          break;
        case "bonus":
          art = l("M49 93V51M28 84 35 55M71 84 65 55",3,"#ffad38")+
            l("M39 88V74M61 93V73",2,cream)+flip(wing)+
            g("translate(9 -1) scale(.82)",star)+spark(20,18,.85)+spark(76,10,.64)+spark(82,75,.8);
          break;
        case "income":
          art = at(38,52,.74,bar)+at(65,52,.68,bar,-14)+at(43,69,.92,bar,3)+
            at(49,34,.8,bar,-6)+spark(20,25)+spark(81,17,.92)+spark(70,76,1.1)+dot(13,43,2.3);
          break;
        case "shift":
          art = l("M53 16C-5 20 14 79 63 72Q90 69 84 54",8,"#49284c")+
            l("M53 16C-5 20 14 79 63 72Q90 69 84 54",5.3,"halo")+
            p("iris","M12 79 59 32 69 43 22 90Z",3.4)+l("M16 79 54 41",2.2,"#fed7ff")+
            l("M25 68 25 83M35 58V73M45 48V63",3,"#ffc854")+
            p("gold","M47 39 54 32 68 46 61 54Z",2.3)+
            dot(17,84,7.6,"gold",2.8)+g("translate(39 7) scale(.56)",star)+diamond(67,34,1.24,"iris")+
            sign("heart",27,29,.74,"rose")+sign("club",66,75,.71,"leaf")+sign("diamond",35,49,.48,"sky")+
            spark(89,14,.85)+spark(11,48,.75)+spark(46,85,.8);
          break;
        case "grow":
          art = p("leaf","M48 40Q45 16 78 10Q84 37 53 43Z",3.3)+
            p("#f6ffbc","M52 33Q56 18 75 14Q56 24 52 33Z")+
            p("leaf","M48 50Q15 51 16 20Q46 20 48 50Z",3.4)+
            p("#f2ffa4","M21 24Q40 25 43 42Q35 30 21 24Z")+
            l("M49 59Q45 38 64 26M48 51 31 35",3.2,"#215546")+
            at(50,70,1.09,gem)+spark(28,62,1.15,white)+spark(85,41,.89)+spark(10,51,.7)+dot(34,13,2.2,cream);
          break;
        case "bluff":
          art = g("rotate(-9 50 50)",
            p("iris","M27 47Q-1 31 18 9Q41 18 27 47Z",2.6)+l("M19 20 31 46",2,cream)+
            p("rose","M64 40Q65 14 86 11L80 19 89 17Q87 39 64 40Z",2.8)+l("M68 35 80 21",2.6,cream)+
            p("paper","M11 31C24 39 28 16 50 27C72 16 76 39 89 31C88 53 82 74 50 89Q12 71 11 31Z",3.4)+
            p("iris","M50 29C72 19 76 41 87 34C85 56 75 75 50 87Z")+
            flip(p("gold","M13 34Q22 37 33 29L43 46 27 64 15 46Z"))+
            flip(p(ink,"M17 41Q31 39 42 51Q28 58 17 41Z")+l("M24 45 34 49",2,"#916ebe"))+
            p(ink,"M28 60Q49 72 72 60Q52 91 28 60Z")+p("rose","M43 71Q51 66 58 71Q50 77 43 71Z")+
            diamond(50,31,1.03,"rose")+spark(61,56,.6))+
            spark(9,61,.7)+spark(86,75,1.05)+dot(46,13,2.4,cream);
          break;
        case "goliath":
          art = g("translate(13 10) scale(.89) rotate(-36 47 50)",
            p("#c06638","M40 41H54V89H40Z",3.4)+l("M42 55 52 49M42 68 52 62M42 81 52 75",4,"#ffb447")+
            p("#fcaf3a","M36 84H58V91L55 94H39L36 91Z",3)+l("M40 86H52",2,cream)+
            p("night","M8 18H82L87 23V47L82 52H12L7 47Z",3.8)+
            p("iris","M10 21H82L84 25H10Z")+p("#7a80d6","M16 27H75L70 31H19Z")+
            p("gold","M6 17H21V54H6L2 49V23ZM73 17H88L92 23V49L88 54H73Z",3)+
            p("#cf6825","M4 47H19V52H8ZM75 47H90L86 52H75Z")+
            l("M6 26 9 21H16M78 21H85L88 26",3,cream)+
            p("gold","M25 35 47 13 70 35 47 57Z",3)+diamond(47,35,1.56,"rose")+
            l("M48 19 56 26",2,cream))+
            spark(10,30,1.15)+spark(66,84,.94)+dot(19,20,2.25,cream);
          break;
        case "bond": {
          const knot = "M50 74C45 62 15 56 15 36C15 9 48 10 50 34C52 10 85 9 85 36C85 56 55 62 50 74Q40 84 23 86M50 74Q60 84 77 86";
          const braid = d=>l(d,12,ink)+l(d,7.5,"#e72b4e")+l(d,2.6,"#ff9382");
          art = braid(knot)+
            p("rose","M25 79 25 91 7 90 13 85 7 79Z M75 79 75 91 93 90 87 85 93 79Z",2.8)+
            dot(25,85,5,"gold",2.2)+dot(75,85,5,"gold",2.2)+
            braid("M50 72C23 64 23 30 50 44C77 30 77 64 50 72Z")+
            sign("heart",50,51,1.69,"gold",1.9)+sign("heart",50,50,1.07,"rose",1.7)+
            diamond(50,73,1.1,"rose")+spark(40,42,.7,white)+spark(77,17,1.05)+spark(8,56,.8)+dot(31,8,2.2);
          break;
        }
        case "small":
          art = pack("leaf","#0c746a",
            p("gold","M50 68C47 61 33 50 33 43Q44 41 50 53Q53 37 68 39Q66 52 55 56V66Z",2.3)+
            l("M40 47 47 54M61 43 53 52",2,cream)+spark(61,57,.58));
          break;
        case "large":
          art = pack("rose","#8a1846",
            p("gold","M33 59 50 35 67 59H56L50 51 44 59Z",2.7)+
            l("M43 48 50 38 57 48",2.3,cream)+diamond(50,62,.71,"gold"));
          break;
        case "portrait":
          art = pack("iris","#602968",at(50,51,.9,crown));
          break;
        case "foil":
          art = pack("halo","#482377",at(50,50,1.4,
            p("halo","M0-15Q2-2 13 0Q2 2 0 15Q-2 2-13 0Q-2-2 0-15Z",1.4,cream)+spark(0,0,.8,white)));
          break;
        case "suit":
          art = pack("sky","#fff3c7",
            sign("heart",50,39,.69,"#e7334c",0)+sign("spade",38,50,.68,ink,0)+sign("club",50,61,.63,ink,0)+
            sign("diamond",62,50,.68,"#d32145",0));
          break;
        case "changeSuit": {
          const arrow = p("gold","M7 46Q12 21 37 18L35 10 53 19 40 33 39 26Q21 27 7 46Z",2.5);
          art = at(34,57,1,card("spade","paper",ink),-16)+
            at(62,45,1,card("heart","paper","#db2445"),16)+arrow+g("rotate(180 50 50)",arrow)+
            spark(12,72,.79)+spark(84,28,.91);
          break;
        }
        case "changeFoil":
          art = at(41,54,1.22,card("diamond","halo","#612a89"),-15)+
            p("gold","M35 88 50 61 64 70Z",2.6)+
            p("iris","M51 68Q44 52 58 37L61 43 63 30Q69 17 91 10L89 32 77 41 88 38Q85 60 65 67Z",3.3)+
            p("#f3c3ff","M58 56Q62 34 86 17L77 38 69 42Z")+
            l("M39 84Q58 69 79 31",3.2,"#fcdb83")+l("M48 61 63 70",4.1,ink)+
            l("M48 61 63 70",2.4,"#ffbd3a")+spark(29,29,.86)+spark(76,81,1.14)+dot(87,67,2);
          break;
        case "random":
          art = g("rotate(12 50 50)",
            p("paper","M16 33 49 14 84 33V72L51 91 16 72Z",3.6)+
            p("iris","M16 33 51 52V91L16 72Z",2.7)+
            p("sky","M51 52 84 33V72L51 91Z",2.7)+
            l("M19 33 51 50 81 33M51 50V87",2.1,cream)+
            p("#d2264d","M42 33Q49 24 58 33Q49 43 42 33Z")+
            dot(26,48,4,white)+dot(34,61,4,white)+dot(41,74,4,white)+
            dot(60,57,3.45,ink)+dot(75,49,3.45,ink)+dot(60,74,3.45,ink)+dot(75,66,3.45,ink))+
            spark(27,18,1.14)+spark(86,26,.8)+spark(80,81,.9);
          break;
        case "gold":
          art = at(50,50,1.08,bar,-12)+spark(27,30,1.28)+spark(81,39,.7);
          break;
        default:
          art = g("translate(0 -3) rotate(-13 50 50)",
            p("paper","M15 20Q17 12 26 12H80V84H24Q15 84 15 75Z",3.1)+
            p("iris","M15 20Q17 12 26 12H82V74H24Q15 74 15 82Z",3.2)+
            l("M28 14V72M23 78H76",2,"#76374f")+l("M33 18H76V68H33Z",1.5,cream)+
            p("gold","M58 24Q46 48 71 49Q64 66 46 54Q31 37 58 24Z",2.6)+spark(65,35,.91)+
            p("rose","M51 76H66V94L59 88 51 94Z",2.3))+
            spark(14,35,1.17)+spark(87,60,.96);
      }
      const defs = [...colors].filter(key=>art.includes("#"+uid+key+")")).map(key=>{
        const ramp = palette[key];
        const stops = ramp.map((hex,i)=>'<stop offset="'+i/(ramp.length-1)+'" stop-color="'+hex+'"/>').join("");
        return '<linearGradient id="'+uid+key+'" x1="0" y1="0" x2="'+(key==="halo" ? .92 : .23)+'" y2="1">'+stops+'</linearGradient>';
      }).join("");
      return '<svg class="shop-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><defs>'+defs+'</defs>'+art+'</svg>';
    };
  })();

  // 月兔奇牌社 · 祝福图鉴。轮廓以中心为原点，配件复用于同一族群的图标。
  const boonArt = (() => {
    "use strict";
    const classic={capacity:"expand",inflate:"bonus",mint:"income",transform:"shift",grow:"grow",bluff:"bluff",goliath:"goliath",bond:"bond"};
    const ink="#33193a", gleam="#fff7c6", white="#fffff2";
    const palette={
      gold:["#fff995","#ffc743","#ec7322"], rose:["#ffa697","#ff405e","#aa1647"],
      berry:["#ffc4f0","#ef55bc","#922579"], sky:["#c6f7ff","#5ec2ff","#3750ad"],
      mint:["#b6fff2","#18dac5","#0e6d99"], leaf:["#e4ff86","#71d951","#0f7f62"],
      iris:["#e9b5ff","#9858ec","#492886"], night:["#8071c1","#3a3570","#201331"],
      paper:["#ffffff","#fff5d3","#f5bd71"], ice:["#ffffff","#c9e8ff","#7588cd"],
      fire:["#ffef73","#ff8445","#bf2151"], rainbow:["#ff8b94","#ffe96b","#63f8cb","#a4c7ff","#eb84f7"]
    };
    let serial=0;
    return function boonArt(key){
      if(Object.hasOwn(classic,key))return shopArt(classic[key]);
      const uid="ba"+(++serial)+"-",used=new Set();
      function paint(c){
        if(!Object.hasOwn(palette,c))return c;
        used.add(c);
        return `url(#${uid}${c})`;
      }
      const style=(color,w,border)=>`fill="${paint(color)}" stroke="${w?paint(border):"none"}" stroke-width="${w}"`;
      const p=(d,color,w=3,border=ink)=>`<path d="${d}" ${style(color,w,border)}/>`;
      const l=(d,color=ink,w=2)=>p(d,"none",w,color);
      const dot=(x,y,r,c=white,w=0,border=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" ${style(c,w,border)}/>`;
      const g=(transform,shapes)=>`<g transform="${transform}">${shapes}</g>`;
      const a=(shape,x=0,y=0,k=1,r=0)=>g(`translate(${x} ${y}) rotate(${r}) scale(${k})`,shape);
      const two=shape=>shape+g("scale(-1 1)",shape);
      const shine=(x,y,k=1,c=gleam)=>a(p("M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10",c,0),x,y,k);
      const sparkles=shine(-33,-28,.89)+shine(39,-11,.61)+shine(29,32,.91)+dot(-40,15,1.7,gleam);
      const gem=(c="mint")=>p("M0-13L10 0 0 13-10 0Z",c,2)+p("M-7 0L0-10V-2Z",white,0)+p("M0 10V1L7 0Z","#66205261",0);
      const badge=(c="gold")=>p("M0-21L6-7 22-5 10 6 14 21 0 13-14 21-10 6-22-5-6-7Z",c,3)+
        p("M0-16V1L-6-5ZM-17-4L-6-5 0 1ZM0 1L9 6 15-3Z",gleam,0)+p("M0 1L11 17 8 5ZM0 1L-11 17 0 11Z","#ac25463c",0);
      const coin=(c="gold")=>dot(0,0,18,c,2.8)+dot(0,0,13,c,1.5,"#a44432")+a(gem("gold"),0,0,.82)+l("M-14-6Q-10-13-4-14",gleam,2.7);
      const suit=(name,c)=>{
        const shapes={
          heart:"M0 18C-32-2-12-26 0-10C12-26 32-2 0 18Z",
          spade:"M0-19C-7-12-18-3-18 4C-18 16-6 14-3 9L-7 18H7L3 9C6 14 18 16 18 4C18-3 7-12 0-19Z",
          club:"M-7-4A10 10 0 1 1 7-4A9 9 0 1 1 3 9L7 18H-7L-3 9A9 9 0 1 1-7-4Z",
          diamond:"M0-19L15 0 0 19-15 0Z"
        };
        const light={heart:"M-13-4Q-11-10-7-9",spade:"M-12 0Q-9-5-4-9",club:"M-5-9Q-4-14 1-14",diamond:"M-8 0L0-11"};
        return p(shapes[name],c,2.6)+l(light[name],"#ffffffcc",2.9);
      };
      const wing=two(p("M-7 6L-10-12Q-27-11-42-22Q-44-9-35-3Q-40 5-29 8Q-30 17-13 15Z","paper",3)+
        l("M-35-3Q-29 1-23 1M-29 8L-21 9","#bf713d",2)+p("M-39-16Q-29-10-12-10L-20-5Q-34-7-39-16Z",white,0));
      const crown=p("M-29-12L-12-4 0-20 12-4 29-12 22 18H-22Z","gold",3)+
        p("M-26-9L-15-2-18 8ZM26-9L15-2 18 8Z","#ea6928",0)+l("M-22 10H22",ink,2.2)+l("M-19 13H18",gleam,1.6)+
        two(dot(-28,-13,3.6,"gold",2))+dot(0,-20,3.6,"gold",2)+a(gem("rose"),0,-1,.82);
      const ribbon=two(p("M-4 4L-24 2-31 38-17 32-8 42Z","rose",2.8)+l("M-21 7L-26 31-17 27-11 35",gleam,1.8));
      const medal=(mark,c="iris")=>dot(0,0,27,"gold",3)+dot(0,0,21,c,2.6)+l("M-22-7Q-18-19-7-22",gleam,2.3)+mark;
      const page=(mark,c="paper")=>p("M-16-25Q-16-28-13-28H13Q16-28 16-25V25Q16 28 13 28H-13Q-16 28-16 25Z",c,3)+
        l("M-11-17V-22H-6M11 17V22H6","#eb6e49",2.3)+mark;
      const fan=(left,middle,right)=>a(left,-20,4,.99,-22)+a(right,20,4,.99,22)+a(middle,0,-2,1.17,0);
      const seven=(c="gold")=>p("M-19-24H19V-13Q3 3 3 25H-12Q-11 3 5-12H-19Z",c,3)+
        l("M-15-19H13M-7 18Q-6 6 3-4",gleam,2.8)+p("M-10 20H1V23H-10Z","#a12c4866",0);
      const fire=c=>p("M-20-5Q-22 6-17 10C-24-10 1-14-7-38Q12-28 10-11L19-19C46 19 17 37 0 37C-21 37-44 19-20-5Z",c,3)+
        p("M-10 7Q5 1 2-16Q18-5 14 12L21 5C32 34-13 42-15 20Z","#fff68c",0);
      const gift=c=>p("M-27-3H27V29H-27Z",c,3)+p("M-26-1H26V8H-26Z","#4624515a",0)+
        p("M-32-11H32V3H-32Z",c,3)+p("M-7-11H7V29H-7Z","gold",2.4)+l("M-27-7H-12M12-7H27",white,2.3)+
        two(p("M0-11Q-5-31-20-27Q-33-12 0-11Z","gold",3)+l("M-17-20Q-9-19-6-14","#d35d26",2))+dot(0,-12,7,"gold",2.5);
      const leaf=p("M2 0Q-17-4-25-23Q1-26 2 0Z","leaf",2.8)+l("M-17-17L2 0","#187356",2.2)+l("M-5-15Q-12-20-18-20",gleam,2);
      const blade=p("M0-41L10-25 6 14H-6L-10-25Z","ice",3)+
        p("M0-36L7-24 4 10H0Z","#8494df",0)+l("M-4-21L-2 5",white,2.1)+p("M-4 15H4V35H-4Z","iris",3)+
        p("M-21 7L-12 12H12L21 7 19 18H-19Z","gold",3)+a(gem("mint"),0,14,.84)+dot(0,35,5,"gold",2);
      const heart=suit("heart","rose"), joker=suit("spade","night");
      let shape;
      switch(key){
        case "r21": {
          const ghost=c=>p("M-16-1A16 16 0 1 1 16-1Q15 14 22 20L11 16 5 23-2 17-13 22Q-20 10-16-1Z",c,3)+
            two(dot(-6,1,2.8,ink)+dot(-6,.2,.84))+l("M-12-6Q-10-11-4-12",white,2.4)+l("M-3 6Q0 9 3 6",ink,2);
          shape=a(ghost("iris"),-23,7,.95,-22)+a(ghost("mint"),22,9,.96,19)+a(ghost("paper"),-1,-11,1.29,6);
          break;
        }
        case "r22":
          shape=two(l("M-18-21L-24-32M-30-14L-38-22M-20 22L-26 30","gold",4))+
            p("M-42 0Q0-50 42 0Q0 50-42 0Z","paper",3.5)+dot(0,0,20,"iris",3)+a(gem("night"),0,0,1.21)+
            dot(-8,-8,5)+dot(8,7,2.7)+a(gem("gold"),0,-32,.78)+a(gem("gold"),0,32,.78);
          break;
        case "r23":
          shape=a(badge("iris"),-22,-6,.93,-18)+a(badge("mint"),22,-6,.93,18)+
            a(badge("rose"),0,-22,.81)+a(badge(),0,9,1.43)+shine(-8,7,1.1,white);
          break;
        case "r24": {
          const three=p("M-9-10V-15H9V-5L5 0 9 3V15H-9V9H2V3H-6V-3H2V-9Z","iris",2.3);
          shape=fan(page(a(joker,0,0,.66),"mint"),page(three),page(a(heart,0,0,.66),"rainbow"));
          break;
        }
        case "r25":{
          const bun=c=>p("M-12-7Q-24-30-12-33Q-5-34-3-11H2Q8-36 15-32Q26-29 12-6Q27 15 0 20Q-30 18-12-7Z",c,3)+
            l("M-13-25L-10-15M13-24L9-15","#ff928b",3.5)+two(dot(-7,3,2.4,ink))+l("M-3 8Q0 11 3 8");
          shape=a(bun("paper"),-18,1,1.08,-14)+a(bun("sky"),18,1,1.08,14)+a(heart,0,23,.94);
          break;
        }
        case "r26":
          shape=p("M-31-1V-16Q-29-30-14-30H14Q29-30 31-16V-1Z","iris",3)+
            l("M-28-6H28",ink,12)+a(coin(),-20,-8,.9)+a(coin(),4,-14,1.04)+a(coin(),22,-3,.95)+
            p("M-34 0H34V32H-34Z","rose",3.2)+two(p("M-30 1H-22V32H-30Z","gold",2))+
            p("M-36-4H36V5H-36Z","gold",2.8)+a(gem(),0,12,1.42);
          break;
        case "r27": {
          const arrow=p("M-28-6Q-25-29-1-30L-2-39 16-26 0-14-1-22Q-18-23-28-6Z","gold",2.4);
          shape=a(arrow,-10,0)+a(arrow,10,0,1,180)+p("M0-29C-8-9-33 8-16 23C3 41 37 24 19-1Z","rose",3.2)+
            l("M-14 9Q-15 4-6-6",white,3.6)+a(suit("heart","paper"),2,13,.6);
          break;
        }
        case "r31":{
          const bone=p("M-5-31Q-15-37-10-43Q-6-47 0-42Q7-48 11-42Q14-35 5-31V31Q13 34 11 40Q8 46 0 42Q-9 48-12 39Q-12 34-5 31Z","paper",3);
          shape=a(bone,0,0,1,49)+a(bone,0,0,1,-49)+
            p("M-17 11C-40 1-28-30 0-30C28-30 40 1 17 11V21H-17Z","ice",3.2)+
            two(dot(-12,-3,7,"night",2)+dot(-14,-5,2.1)+l("M-6 21V15"))+p("M0 3L4 10H-4Z",ink,0)+a(gem("iris"),0,-21,.62);
          break;
        }
        case "r33":
          shape=two(p("M-18-2Q-40-7-38-32Q-27-13-10-23Z","rose",3))+
            p("M-10-14L-19-31-5-28 0-37 8-28 21-32 11-14Q45 10 25 31Q1 43-25 31Q-43 12-10-14Z","night",3)+
            p("M-16-18H16V-10H-16Z","gold",2.8)+a(coin(),1,12,1.1)+shine(13,-14,.7);
          break;
        case "r34":
          shape=a(l("M-3 39Q8 20-1 4",ink,9)+l("M-3 39Q8 20-1 4","#77c64e",4)+
            a(leaf,3,32,1.13,-9)+g("translate(3 24) scale(-1.18 1.18)",leaf)+
            p("M-23-9Q-37-25-16-31Q-4-47 12-34Q33-36 28-15Q40-1 20 8Q4 25-12 11Q-33 10-23-9Z","rose",3.4)+
            p("M-19-21Q3-36 20-16Q15-4 6 3Q-21-1-19-21Z","#e52d57",2.7)+
            l("M-19-20Q3-25 9-10Q2-2-8-10Q-4-15 0-12M-22-9Q-12 9 20 8M-12 11L-2 4","#80203f",2.8)+
            l("M-23-25Q-20-29-14-29M-5-33Q0-37 6-32M13 3Q20 2 24-4","#ffb8b0",3),0,0,1,20);
          break;
        case "r36":
          shape=p("M-26 34L-19-2-26-6V-20H-14V-12H-6V-20H6V-12H14V-20H26V-6L19-2 26 34Z","ice",3.4)+
            l("M-19-2H19M-20 5H-11M-12 5V-2M10 10H21M-22 21H-14M16 21H21","#5260ab",2.6)+
            p("M-8 32V18A8 8 0 0 1 8 18V32Z","night",2)+p("M-30 30H30V37H-30Z","gold",3)+
            l("M0-20V-41",ink,4)+p("M1-40L27-35 14-27H1Z","rose",2.5)+dot(0,-40,3.7,"gold",2);
          break;
        case "r37":
          shape=a(wing,0,5)+a(fire("mint"),0,-3,.93)+a(heart,0,12,1.2)+shine(-9,6,.8,white);
          break;
        case "r41":{
          const ring=dot(0,0,21,"none",12,ink)+dot(0,0,21,"none",7,"gold")+l("M-18-9Q-15-17-6-19",white,2.3);
          shape=a(ring,-13,8)+a(ring,13,8)+l("M-4 28Q5 21 8 12",ink,12)+l("M-5 27Q5 22 8 10","#ffa534",7)+a(heart,0,-21,.99);
          break;
        }
        case "r42":shape=a(ribbon,0,1)+a(medal(a(badge(),0,0,.8)),0,-9,1.07);break;
        case "r43":shape=a(gift("iris"),0,12)+a(crown,0,-18,1.02)+a(gem(),0,20,.89);break;
        case "r44":
          shape=two(p("M-15-9Q-37-3-40-35L-27-22-29-31-12-19Z","gold",2.9))+
            p("M-30 12V-4Q-27-31 0-28Q27-31 30-4V12L25 25 0 37-25 25Z","night",3.6)+
            two(p("M-26-6L-4 6-7 14-23 6Z","rose",2)+l("M-19 0L-10 5",gleam,1.8))+
            p("M-11-29L0-41 11-29 4 12 0 23-4 12Z","gold",3)+a(gem("rose"),0,-21,.84)+
            two(l("M-14 18L0 29","#aa92f7",2.7));
          break;
        case "r45":
          shape=a(p("M-4-8H4V36H-4Z","gold",2.5)+dot(0,36,5,"gold",2.2)+
            p("M-3 3Q-25-5-26 13Q-18 5-7 20L-16 23Q-1 33 8 15Z","rose",2.3)+
            a(medal(gem()),0,-19,.9)+a(crown,0,-28,.62),0,0,1,38);
          break;
        case "r46":
          shape=a(fire("iris"),0,0,1.08)+a(crown,-25,14,.57,-15)+a(crown,25,14,.57,15)+
            a(crown,0,-10,.87)+a(gem("iris"),0,-10,.94);
          break;
        case "r47":shape=a(wing,0,0)+a(blade,0,1,1.11)+a(crown,0,-5,.86);break;
        case "r51":
          shape=a(medal(a(seven(),0,0,.68),"night"),0,1,1.23)+
            two(p("M-41-5L-29 0-41 5Z","gold",2.4))+two(dot(-23,24,3.1,"gold",2))+
            a(gem("rose"),0,-34,.87);break;
        case "r52":
          shape=a(gift("mint"),0,5,1.14)+a(seven(),0,13,.78);break;
        case "r53":
          shape=a(p("M-33-24H-18V6A18 18 0 0 0 18 6V-24H33V6A33 33 0 0 1-33 6Z","rose",3.4)+
            two(p("M-34-25H-17V-12H-34Z","ice",2.6)+l("M-28-5V6",white,2.6))+
            a(seven(),0,-14,.76),0,0,1,8);break;
        case "r54":
          shape=two(p("M-14-26L-38-6-30-2-43 20-17 6Z","fire",2.5))+
            a(seven("mint"),-13,-4,1.12,-14)+a(seven(),12,4,1.32,13);break;
        case "r55":
          shape=a(wing,0,3)+a(seven("paper"),0,8,1.23)+g("translate(0 -30) scale(1 .32)",dot(0,0,23,"none",12,ink)+dot(0,0,23,"none",7,"gold"))+
            shine(-14,-32,.82,white);break;
        case "r56":
          shape=fan(page(a(seven("mint"),0,0,.64),"paper"),page(a(seven(),0,0,.73),"iris"),page(a(seven("rose"),0,0,.64),"paper"));break;
        case "r72":
          shape=dot(0,0,33,"none",7,ink)+dot(0,0,33,"none",4,"rainbow")+a(heart,0,-30,.8)+a(joker,30,0,.8)+
            a(suit("diamond","rose"),0,30,.8)+a(suit("club","night"),-30,0,.8)+a(gem("gold"),0,0,1.54);break;
        case "r73":shape=fan(...[0,1,2].map(()=>page(a(heart,0,0,.66))));break;
        case "r75":
          shape=a(gem("mint"),-22,6,1.6,-26)+a(gem("mint"),22,6,1.6,26)+a(gem("mint"),0,-6,2.36)+shine(-12,-12,.75);break;
        case "r76":
          shape=l("M0 37V-9M0 23L-23 4M0 10L23-10",ink,9)+l("M0 37V-9M0 23L-23 4M0 10L23-10","gold",4)+
            a(leaf,-13,14,1.16)+g("translate(13 1) scale(-1.16 1.16)",leaf)+a(gem("mint"),0,-22,1.42)+
            a(gem("rose"),0,32,.93);break;
        case "r77":{
          const chip=c=>g("scale(1 .62)",dot(0,10,28,c,4)+dot(0,0,28,c,3)+dot(0,0,19,c,3,gleam)+
            two(l("M-25 0H-20M-17-18L-14-15M-17 18L-14 15",white,4)));
          shape=a(chip("rose"),5,16,1.06)+a(chip("iris"),-6,0,1.06)+a(chip("mint"),3,-15,1.06)+a(badge(),4,-19,.68);
          break;
        }
        case "r81":
          shape=l("M-29 11V-31M30 11V-31",ink,5)+p("M-32-31H32L41-15H-41Z","rainbow",2.8)+
            l("M-19-29L-22-17M0-29V-17M19-29L22-17",gleam,3)+a(badge(),0,-24,.64)+
            p("M-41 4H41L30 23H-31Z","rose",3.4)+l("M-35 9H35",gleam,2.8)+two(a(coin(),-21,26,.85))+
            a(heart,-15,1,.72)+a(joker,15,1,.72);break;
        case "r82":
        case "r83":{
          const red=key==="r82", c=red?"rose":"night";
          shape=a(page(a(suit(red?"heart":"club",c),0,0,.73)), -15,1,1.15,-16)+
            a(page(a(suit(red?"diamond":"spade",c),0,0,.79)),15,-2,1.15,15)+a(gem(c),0,21,.88);
          break;
        }
        case "r84":
          shape=two(a(leaf,-7,23,1.15,-19))+a(heart,0,-3,1.75)+a(crown,0,-23,.8)+shine(-17,-8,.91,white);break;
        case "r85":
          shape=a(ribbon,0,1)+a(medal(joker,"ice"),0,-8,1.15)+a(gem("iris"),0,25,.77);break;
        case "r86":
          shape=l("M0-24V29M-29 32H29M-27-13H27",ink,9)+l("M0-24V29M-29 32H29M-27-13H27","gold",4.6)+
            two(l("M-40 9L-26-14-12 9",ink,4)+l("M-40 9L-26-14-12 9",gleam,1.9)+
              p("M-42 8Q-26 36-10 8Z","gold",2.7)+dot(-26,-14,4,"gold",2))+
            a(gem("rose"),0,-22,1.61);break;
        case "r87":
          shape=a(wing,0,2)+a(suit("club","leaf"),0,0,1.49)+a(gem("gold"),0,31,.91);break;
        case "r94":
          shape=a(p("M-37-23H37V-9Q23 0 37 9V23H-37V9Q-23 0-37-9Z","gold",3.5)+
            two(l("M-21-17V-12M-21-3V2M-21 12V17","#b4452c",3))+a(badge("rose"),0,-1,.78),0,1,1.06,-22);break;
        case "r95":
          shape=a(blade,1,0,1.14,-48)+a(blade,-1,0,1.14,48)+a(gem("rose"),0,0,1.36);break;
        case "r98":
          shape=l("M-15-4V-18A15 15 0 0 1 15-18V-4",ink,9)+l("M-15-4V-18A15 15 0 0 1 15-18V-4","gold",4.5)+
            p("M-28-11H28L35 30 26 35H-26L-35 30Z","berry",3.3)+l("M-25-6L-30 26","#ffb8dc",3.2)+
            two(dot(-15,-7,3,"gold",1.8))+a(coin(),0,13,1.03);break;
        case "r99":
          shape=a(fire("fire"),0,-2,1.15)+a(p("M-18-20H18Q21-20 21-17V17Q21 20 18 20H-18Q-21 20-21 17V-17Q-21-20-18-20Z","night",3.2)+
            two(dot(-12,-11,3.5,gleam)+dot(-12,11,3.5,gleam))+dot(0,0,5.6,"rose",1.6,"#ffe795"),0,8,1.13,17);
          break;
        default:return shopArt("back");
      }
      const defs=[...used].filter(c=>shape.includes("#"+uid+c+")")).map(c=>{
        const colors=palette[c];
        return `<linearGradient id="${uid}${c}" x1="0" y1="0" x2=".26" y2="1">`+
          colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join("")+"</linearGradient>";
      }).join("");
      return `<svg class="shop-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round"><defs>${defs}</defs>${a(shape+sparkles,50,50)}</svg>`;
    };
  })();

  /* 固定种子和操作序列重建独立对局，不写正在玩的存档。 */
  function createReview({G,getGame,show,heading,icon,avatar}){
    const key="moon-rabbit.v3.last", lastButton=document.querySelector('[data-act="lastReplay"]');
    const popup=document.querySelector("#popup"), panel=document.querySelector("#content");
    const esc=v=>String(v).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
    const names={self:"自身",all_players:"所有在场玩家",other_players:"其他在场玩家",specific_player:"指定玩家"};
    const phases={draft:"初选",choosing:"决策",ready:"准备开牌",rewind:"回溯",settling:"准备结算",roundEnd:"本轮结算",shop:"商店",gameOver:"终局"};
    let saved=null,tape,match,step,index,timer=0;
    try{saved=JSON.parse(localStorage.getItem(key));}catch{}
    lastButton.hidden=!saved;
    function remember(s){
      saved=G.record(s);
      try{localStorage.setItem(key,JSON.stringify(saved));}catch{}
      lastButton.hidden=false;
    }
    function chain(e){
      const d=G.BUILD.blessings[e.key];
      return `<details class="chain"><summary><b>${d.id} · ${d.name}</b>　${esc(e.text.split(" · ")[0])} → ${G.CONFIG.names[getGame()?.mode||match?.mode||"training"][e.targetId]}<small>${e.timing}</small></summary>
        <p>${e.round} 轮 · ${e.turn} 回合　${names[e.scope]}　获得序号 #${e.acquiredAt}</p>
        ${e.card?`<p>关联牌　${esc(e.card)}</p>`:""}<p>${e.changes.map(esc).join("，")}</p></details>`;
    }
    const control=(task,label,disable=false)=>`<button data-review="${task}" ${disable?"disabled":""}>${label}</button>`;
    const nav=active=>`<div class="tabstrip review-tabs">
        ${control("round","轮次复盘",active==="round"||!match.history.length)}
        ${control("tape","种子回放",active==="tape")}</div>`;
    const hand=p=>p.hand.map(c=>`<span class="paper-chip" title="${esc(c.source)}">
        <b class="${"♥♦".includes(c.suit)?"red":""}">${c.suit}${c.rank}</b>${c.temporary?" 临":""}${G.BUILD.foils[c.drawFoil||c.foil]||""}</span>`).join("")||"暂无手牌";
    function round(){
      stop();
      const h=match.history[index], a=h.start;
      const lines=h.results.map(r=>{
        const p=h.players[r.id], old=a.players[r.id], shop=h.shop?.[r.id];
        return `<details class="round-player"><summary>${avatar(p.id)}<b>${p.name}</b> <span>${r.bust?"爆牌":r.points+" + "+r.bonus+" = "+r.total}</span>
           <span>${icon("carrot")}${r.loss?"−"+r.loss:"免扣"}　金块 +${r.gold}</span></summary>
           <div>${hand(p)}</div>
           <p>逐牌点数　${r.values.join(" + ")||"0"}${r.rewrite!=null?"　改写后计 "+r.points+" 点":""}</p>
           <p>上限 ${old.limit} → ${p.limit}　萝卜点 ${old.hp} → ${p.hp}　金块 ${old.gold} → ${p.gold}　已弃 ${p.discarded.length} 张</p>
           <p>牌库 ${old.library} → ${p.library.filter(c=>!c.temporary).length} 张　祝福 ${p.blessings.map(b=>(b.suit||"")+G.BUILD.blessings[b.key].name).join("、")}</p>
           ${shop && p.hp>0?`<p>离店后　${shop.gold} 金块 · ${shop.size} 张牌 · ${shop.blessings.length} 项祝福</p>
           ${shop.purchases.map(row=>`<p>${esc(row)}</p>`).join("")}`:""}</details>`;
      }).join("");
      const events=match.events.filter(e=>e.round===h.round && e.type==="chain");
      show(heading("对局复盘")+nav("round")+`<div class="review">
        <div class="nav-step">${control("prev","上一轮",!index)} <strong>第 ${h.round} 轮 / 共 ${match.history.length} 轮</strong>
        ${control("next","下一轮",index===match.history.length-1)}</div>
        <p class="fine">起始　${h.order.map(id=>match.players[id].name).join(" → ")}</p>
        ${lines}
        <details class="card-zone"><summary>本轮触发链 · ${events.length} 条</summary>${events.map(chain).join("")}</details>
        <p class="fine">种子 ${esc(tape.seed)} · 点击座位展开明细</p></div>`,true);
    }
    function stop(){clearInterval(timer);timer=0;}
    popup.addEventListener("close",stop);
    function renderStep(){
      const s=G.replay(tape,step), n=tape.commands.length;
      if(step>=n)stop();
      const current=G.currentActor(s)??G.actor(s);
      const rows=s.players.map(p=>`<div class="replay-player ${p.id===current?"active":""}">
        <header>${avatar(p.id)}<b>${p.id===s.starter?"✦ ":""}${p.name}</b>　${p.hp?p.points+" / "+p.limit+"　+"+p.bonus:"淘汰"}</header>
        <div>${hand(p)}</div><small>萝卜 ${p.hp}　金块 ${p.gold}　手牌 ${p.hand.length}/${p.handLimit}</small>
        <p>${p.blessings.map(b=>(b.suit||"")+G.BUILD.blessings[b.key].name).join(" · ")||"尚未选取"}</p>
        </div>`).join("");
      const recent=s.events.slice(-4).reverse().map(e=>e.type==="chain"?chain(e):`<p>${esc(e.text)}</p>`).join("");
      show(heading("对局复盘")+nav("tape")+`<div class="review">
        <p class="fine">种子 ${esc(tape.seed)}　·　第 ${s.round} 轮 / ${s.turn} 回合　${phases[s.phase]}</p>
        <div class="nav-step">${control("back","上一步",!step)}${control("play",timer?"暂停":step===n?"重播":"播放",!n)}
        ${control("forward","下一步",step===n)}<b>${step} / ${n}</b></div>
        <input id="seek" type="range" min="0" max="${n}" value="${step}" aria-label="回放进度">
        <div class="replay-grid">${rows}</div><section class="replay-log">${recent}</section></div>`,true);
    }
    function open(last=false){
      stop();
      try{
        tape=last?saved:G.record(getGame());
        match=G.replay(tape);
        step=0;index=match.history.length-1;
        if(index>=0)round();else renderStep();
      }catch(err){
        console.warn(err);
        show(heading("无法回放")+'<p class="intro">回放与当前配置不兼容。</p>');
      }
    }
    function click(el){
      const act=el.dataset.review;
      if(act==="play"){
        if(timer)stop();
        else{
          if(step===tape.commands.length)step=0;
          timer=setInterval(()=>{
            if(!popup.open||!panel.querySelector("#seek"))return stop();
            if(!document.hidden){step++;renderStep();}
          },G.CONFIG.pace.replay);
        }
        renderStep();return;
      }
      stop();
      if(act==="prev"||act==="next")index+=act==="prev"?-1:1;
      if(["prev","next","round"].includes(act))return round();
      if(act==="forward"||act==="back")step+=act==="back"?-1:1;
      renderStep();
    }
    panel.addEventListener("change",e=>{
      if(e.target.id==="seek"){stop();step=Number(e.target.value);renderStep();}
    });
    return {remember,open,click,chain};
  }

  // 构筑界面只保留尚未确认的购买选项。牌库、金块和随机过程由 engine.js 管理。
  function createMarket({G, getGame, icon, avatar, show, heading, button, changed}) {

    const B = G.BUILD, panel = document.querySelector("#atelier");
    const type = {blessing:"巫术祝福", pack:"卡牌包", mod:"卡牌改造"};
    const art = item => (!item.kind || item.kind==="blessing") ? boonArt(item.key)
      : item.kind==="pack" ? shopArt(B.packs[item.key].suit?"suit":item.key)
      : shopArt(({suit:"changeSuit",foil:"changeFoil",seven:"small",ace:"large",remove:"random"})[item.key]||"changeFoil");
    const def = item => ({blessing:B.blessings, pack:B.packs, mod:B.mods})[item.kind][item.key];
    const times = {"ON BUST":"爆牌时","ON CARD GAINED":"获得牌时","ON BOON ACQUIRED":"获得祝福时","ON PURCHASE":"购买时","AT DRAW":"抽牌时","WHEN ACQUIRED":"获得时","AT SHOP VISIT":"进店时","AT ROUND START":"轮开始","AT TALLY":"结算时"};
    const timing = d => d.timing.split(" · ").map(t=>times[t] || t).join(" · ");
    const token = n => `<span class="money" title="巫术金块">${shopArt("gold")}${n}</span>`;
    const suitIcon = suit => `<span class="suit${"♥♦".includes(suit)?" warm":""}">${suit}</span>`;
    const name = b => (b.suit ? suitIcon(b.suit) : "") + B.blessings[b.key].name;
    const suits = ["黑桃","红心","方块","梅花"];
    const normal = p => p.blessings.filter(b=>!B.blessings[b.key].extra);
    const extra = p => p.blessings.filter(b=>B.blessings[b.key].extra);
    const count = (p,key,val) => p.library.filter(c=>c[key]===val).length;
    const ranks = B.ranks;
    const sorted = p => [...p.library].sort((a,b)=>B.suits.indexOf(a.suit)-B.suits.indexOf(b.suit) ||
      ranks.indexOf(a.rank)-ranks.indexOf(b.rank) || a.id-b.id);
    const foilText = {wild:"触发所有花色祝福，永久",rewind:"可弃掉本次抽到的牌，永久",
      kingdom:`本轮上限 +${B.kingdomLimit}，一次性`,gold:`获得 ${B.goldFoil} 金块，一次性`};
    const chip = c => {
      const changed=c.pips!=null && c.pips!==(c.rank==="A"?11:Number(c.rank)||10);
      return `<span class="chip" title="${c.source||""}">${suitIcon(c.suit)}${c.rank}${changed?`<small>${c.pips}点</small>`:""}${c.temporary?"<small>临</small>":""}${c.foil?`<small>${B.foils[c.foil]}</small>`:""}</span>`;
    };
    const zone = (title,cards,open=false)=>`<details class="card-zone" ${open?"open":""}><summary>${title} · ${cards.length} 张</summary>
      <div class="zone-grid">${cards.map(c=>`<div>${chip(c)}<small>#${c.id} · ${c.source}${c.reason?" · "+c.reason:""}</small></div>`).join("")||"暂无"}</div></details>`;
    const suitTotals = p => B.suits.map((s,i)=>`<span title="${suits[i]}">${suitIcon(s)}${count(p,"suit",s)}</span>`).join("");
    let cursor = null, selection = null;
    function stats(p) {
      const numbers = ranks.map(r=>`<span>${r}<b>${count(p,"rank",r)||"·"}</b></span>`).join("");
      const foils = Object.entries(B.foils).map(([f,n])=>`<span title="${foilText[f]}">${n} <b>${count(p,"foil",f)}</b></span>`).join("");
      return `<div class="stats">
        <div class="stats-head"><strong>私有牌库 · ${p.library.length} 张</strong><div class="suit-count">${suitTotals(p)}</div></div>
        <div class="ranks" aria-label="各牌面张数">${numbers}</div><div class="foils">${foils}</div></div>`;
    }
    function slots(p) {
      const rows = normal(p);
      const slot = b => `<span class="slot" title="${B.blessings[b.key].desc}">${art(b)}<b>${name(b)}</b></span>`;
      return `<div class="blessings">
        <div class="stats-head"><strong>我的祝福 · ${rows.length} / ${B.slots}</strong><span>预计上限 ${G.nextLimit(p)}</span></div>
        <div class="slots">${Array.from({length:B.slots},(_,i)=>rows[i]?slot(rows[i]):'<span class="slot empty">空槽</span>').join("")}</div>
        <div class="addons">附加祝福${extra(p).map(slot).join("") || "　暂无"}</div></div>`;
    }
    function inspect(id) {
      const s = getGame(), p = s.players[id];
      const tabs = [...s.players.slice(s.starter),...s.players.slice(0,s.starter)].map(q=>`<button data-market="inspect" data-id="${q.id}" aria-pressed="${id===q.id}">${avatar(q.id)}${q.name}${s.starter===q.id?" ✦":""}</button>`).join("");
      const list = p.blessings.map(b=>{
        const d = B.blessings[b.key];
        return `<li>${art(b)}<div><b>${name(b)}</b> <small>${d.extra?"附加 · ":""}${timing(d)}${d.limitPerRound?" · 剩 "+(d.limitPerRound-b.used)+"/"+d.limitPerRound+" 次":""}</small><p>${d.desc}</p></div></li>`;
      }).join("");
      const library = p.human ? stats(p)+zone("完整牌库",sorted(p))+
        zone("剩余牌库",sorted({library:p.deck})) : `<p class="fine">私有牌库 ${p.library.length} 张 · 剩余 ${p.deck.length} 张</p>`;
      const hand=`<div class="area-line">${!p.hp?"已淘汰 · ":""}手牌 ${p.hand.length}/${p.handLimit}　已抽 ${p.drawn.length}　已弃 ${p.discarded.length}${p.goldLocked?"　金块锁定":""}</div>`;
      show(heading("牌库与祝福") + `<div class="inspect"><div class="tabstrip">${tabs}</div>
        <div class="libline">${token(p.gold)}<span>${icon("carrot")} ${p.hp}</span>常驻上限 ${p.baseLimit}　本轮上限 ${p.limit}</div>
        ${hand}${library}${zone("当前手牌",p.hand,true)}${zone("本轮已抽出",p.drawn)}${zone("本轮已弃置",p.discarded)}
        <h3>祝福 ${normal(p).length} / ${B.slots}　附加 ${extra(p).length}</h3>
        <ul class="owned">${list||"<li>尚未获得祝福</li>"}</ul></div>`, true);
    }
    function offer(s,p,item,i) {
      const d = def(item), draft = s.phase==="draft", cost = draft?0:G.price(p,item);
      const target = item.kind!=="blessing" || d.suit;
      const blocked = !draft && !item.sold && G.offerError(s,p.id,i);
      const price = cost<d.price ? `<s>${d.price}</s>` : "";
      const tag = item.kind==="blessing" ? (d.extra?"附加祝福":d.suit?"花色祝福":"巫术祝福") : type[item.kind];
      const label = item.sold?"已购买":blocked?(cost>p.gold?"余额不足":blocked):
        draft?(d.suit?"选择花色":"选取祝福"):(target?"选择":"购买");
      const lock = draft||item.sold?"":`<button class="locker" data-market="lock" data-idx="${i}" aria-pressed="${item.locked}"
        title="${item.locked?"解锁":"锁定至下次进店"}" aria-label="${item.locked?"解锁":"锁定"}${d.name}">${icon(item.locked?"lock":"unlock")}</button>`;
      const line = item.kind==="blessing"?timing(d):item.kind==="pack"?`${item.cards.length} 选 1 · 下轮生效`:`${item.cardIds.length} 张候选`;
      return `<article class="ware ${item.sold?"sold":""} ${item.locked?"locked":""}" data-kind="${item.kind}" data-key="${item.key}">
        <header>${item.locked?icon("lock")+" 已锁定":tag}${lock}</header>
        <div class="drawing">${art(item)}</div><div class="ware-copy">
          <h3>${d.name}</h3><small title="${d.timing||line}">${line}</small><p>${d.desc}</p></div>
        <button class="take" data-market="take" data-idx="${i}" ${blocked||item.sold?"disabled":""}>
          ${!draft&&!item.sold?price+token(cost):""}${label}${draft?icon("right"):""}</button></article>`;
    }
    function render(message="") {
      const s = getGame(), id = G.actor(s), p = s.players[id], phase = s.phase;
      const draft = phase==="draft", rewind = phase==="rewind";
      const user = `<span class="buyer">${avatar(id)}${p.name}</span>`;
      const key = [id,phase,s.round].join("-");
      if (cursor!==key) panel.scrollTop=0;
      cursor=key;
      panel.className=phase;
      const deck = `<button class="deck-link" data-market="inspect" data-id="${id}">${icon("stack")} 牌库 ${p.library.length} 张
        <span class="suit-count">${suitTotals(p)}</span>${icon("right")}</button>`;
      const title = text => `<h2>${icon("star")}${text}${icon("star")}</h2>`;
      if (rewind) {
        const over = p.points>p.limit;
        panel.innerHTML = `<div class="counter rewind-box">${user}${title("回溯 · 保留还是丢弃")}
          <div class="magic-card">${chip(p.lastDraw)}</div>
          <p>上限 ${p.limit} <span class="${over?"bad":""}">保留 ${p.points} 点${over?"（超限）":""}</span>丢弃 ${G.discardScore(p)} 点</p>
          <p class="fine">仅从本轮手牌中移除，牌库与回溯附术保留。</p>
          <div class="actions"><button data-market="keep" class="action ${over?"outline":"gold"}">保留</button>
          <button data-market="discard" class="action ${over?"gold":"outline"}">丢弃</button></div></div>`;
        return;
      }
      const cards = `<div class="shelf" style="--wares:${draft?p.draft.length:p.shop.length}">${(draft?p.draft:p.shop).map((it,i)=>offer(s,p,it,i)).join("")}</div>`;
      if (draft) {
        panel.innerHTML=`<div class="counter"><div class="draft-title">${title("选择初始祝福")}
          <div>${user}<span>${s.starter===p.id?"起始位 · ":""}${p.draft.length} 选 1，整局生效。选定后不能替换。</span></div></div>
          ${cards}${deck}</div>`;
        return;
      }
      const next = s.queue.slice(1).map(i=>s.players[i]).find(q=>q.human);
      const tip = (p.visits===1?"首店只售祝福 · ":"")+(p.discount?`首件祝福仅需 ${B.discountPrice} 金块`:"锁定商品可保留至下次进店");
      panel.innerHTML = `<div class="counter"><div class="shop-head">
          <div class="wallet">${user}${token(p.gold)}${p.goldLocked?icon("lock"):""}</div><div>${title("月夜商店")}<p>${tip}</p></div>
          <button class="refresh" data-market="refresh" ${p.gold<G.refreshPrice(p)||p.shop.every(i=>i.locked)?"disabled":""}>
          ${icon("restart")}${G.refreshPrice(p)?"刷新 "+token(G.refreshPrice(p)):"免费刷新"}</button></div>
        ${cards}<div class="build-info">${slots(p)}${stats(p)}</div>
        <div class="shop-bottom"><div class="fine" role="status">${message||"仅金块可消费 · 价格与发放均为近似数值"}</div>
        <button class="action gold" data-market="leave">${next?"交给"+next.name:"开始下一轮"}${icon("right")}</button></div></div>`;
    }

    function configure() {
      const s = getGame(), id = G.actor(s), p = s.players[id], draft = s.phase==="draft";
      const {idx,options} = selection, item = (draft?p.draft:p.shop)[idx], d = def(item);
      const option = (k,v,label) => `<button data-market="${k}" data-value="${v}" aria-pressed="${options[k==="card"?"cardId":k]===v}">${label}</button>`;
      let body = "";
      if(item.kind==="pack"){
        body=`<h3>选一张加入私有牌库</h3><div class="options pack-picks">${item.cards.map((c,i)=>option("pick",i,
          `<span class="pack-face">${suitIcon(c.suit)}${c.rank}</span><span>${B.foils[c.foil]||"无附术"}</span>`)).join("")}</div>
          <p class="fine">${foilText[item.cards[options.pick]?.foil]||"确认后扣款，下轮生效。"}</p>`;
      }
      if (item.kind==="mod") {
        const cards=item.cardIds.map(id=>p.library.find(c=>c.id===id)).filter(Boolean);
        body = `<h3>选择改造对象 · ${cards.length} 选 1</h3><div class="options pool">${cards.map(c=>option("card",c.id,chip(c)+" #"+c.id)).join("")}</div>`;
        if(item.key==="random")body+=`<h3>选择一项变化</h3><div class="options effects">${item.effects.map(e=>option("effect",e.key,e.name)).join("")}</div>`;
      }
      if (item.key==="suit"||item.kind==="blessing" && d.suit) {
        body += `<h3>选择花色</h3><div class="options">${B.suits.map((v,i)=>option("suit",v,`${suitIcon(v)}${suits[i]} · ${count(p,"suit",v)}`)).join("")}</div>`;
      }
      if (item.kind==="mod" && item.key==="foil") {
        body += `<h3>指定附术</h3><div class="options">${Object.entries(B.foils).map(([v,n])=>option("foil",v,n)).join("")}</div>
          <p class="fine">${foilText[options.foil]||"永久附术可重复触发，单次附术抽到后消失。"}</p>`;
      }
      const error = draft ? (!options.suit ? "请选择花色" : "") : G.checkBuy(s,id,idx,options);
      const cost = draft?"确认选择":`确认购买 ${token(G.price(p,item))}`;
      const scroll = document.querySelector("#content").scrollTop;
      show(heading(d.name)+`<div class="configure"><p class="intro">${d.desc}</p>${body}
        <div class="actions">${button("close","取消","outline")}
          <button class="action gold" data-market="confirm" ${error?"disabled":""}>${error||cost}</button></div></div>`, true);
      document.querySelector("#content").scrollTop=scroll;
    }
    function acquire() {
      const s = getGame(), id = G.actor(s), p = s.players[id];
      const {idx,options} = selection;
      const draft = s.phase==="draft", item = (draft?p.draft:p.shop)[idx];
      const before = p.library.length;
      if (!(draft ? G.choose(s,id,idx,options.suit) : G.buy(s,id,idx,options))) return;
      selection = null;
      document.querySelector("#popup").close();
      let message = "";
      if (!draft) {
        const added = p.library.slice(before);
        message = item.kind==="pack"? "下轮加入 " + added.map(chip).join("") :
          item.kind==="mod"? (p.library.some(c=>c.id===options.cardId)?"改造完成 " + chip(p.library.find(c=>c.id===options.cardId)):"已删除 #"+options.cardId) : "已获得 " + def(item).name;
      }
      changed(s.phase==="shop"?message:"",draft);
    }
    function click(el) {
      const s=getGame(), id=G.actor(s), p=s.players[id];
      const {market,idx,value}=el.dataset, i=Number(idx);
      if (market==="inspect") return inspect(Number(el.dataset.id));
      if (!p || !p.human) return;
      switch(market) {
        case "lock":
          if (G.toggleLock(s,id,i)) changed(p.shop[i].locked?"已锁定，刷新时保留并带到下次进店。":"已解锁。");
          break;
        case "refresh":
          if (G.refresh(s,id)) changed("商品已刷新。");
          break;
        case "take": {
          const item = (s.phase==="draft"?p.draft:p.shop)[i];
          selection = {idx:i,options:{}};
          if (item.kind!=="blessing" || def(item).suit) configure();
          else acquire();
          break;
        }
        case "pick": case "effect": case "card": case "suit": case "foil":
          if (market==="card") selection.options.cardId=Number(value);
          else selection.options[market]=market==="pick"?Number(value):value;
          configure();
          break;
        case "confirm": acquire(); break;
        case "leave": if(G.leaveShop(s,id)) changed("",true); break;
        case "keep": case "discard": if(G.rewind(s,id,market==="discard")) changed("",false); break;
      }
    }
    return {render, click, inspect};
  }

  // 牌桌、动画、计时与操作入口。
  const G = window.RadishGame, C = G.CONFIG;
  const $ = selector => document.querySelector(selector);
  const btn = name => $(`[data-act="${name}"]`);
  const popup = $("#popup"), content = $("#content");
  const levels = { easy: "简单", normal: "普通", hard: "困难" };
  const tips = { easy: "保守，倾向于早停", normal: "均衡，稳中求胜", hard: "激进，参考对手点数和萝卜点" };
  const pace = C.pace;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const layer = $("#motion");
  let motion = null;
  let game = null, difficulty = "normal", fixedSeed = "";
  let stage, remaining, aiWait, guard, timeLeft, lastTick = 0, pendingFrame = 0;
  let audio, sound = true;

  const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const avatar = id => `<span aria-hidden="true" class="avatar face${id}"></span>`;
  const heading = title => `<h2 id="heading">${icon("star")}${title}${icon("star")}</h2>`;
  const button = (key, title, color = "gold") =>
    `<button class="action ${color}" data-act="${key}">${title}</button>`;
  document.querySelectorAll("[data-icon]").forEach(el => el.innerHTML = icon(el.dataset.icon));
  $(".fireflies").innerHTML = [
    [4,45,12], [9,33,18], [18,89,14], [30,12,15], [44,27,12], [49,67,15],
    [53,14,19], [62,83,11], [89,46,14], [96,23,13], [78,12,12], [91,78,18], [38,74,8]
  ].map(([x,y,size],i) => `<i style="left:${x}%;top:${y}%;font-size:${size}px;animation-delay:-${i*.77}s">${icon("star")}</i>`).join("");

  function tone(kind) {
    if (!sound || !window.AudioContext) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === "suspended") audio.resume().catch(() => {});
      const notes = { click:[550], deal:[440,660], draw:[740,988], bust:[330,220], end:[493,659,740,988] };
      notes[kind].forEach((hz,i) => {
        const osc = audio.createOscillator(), gain = audio.createGain();
        const t = audio.currentTime + i * .085;
        osc.frequency.value = hz;
        osc.type = kind === "bust" ? "triangle" : "sine";
        gain.gain.setValueAtTime(.0001,t);
        gain.gain.exponentialRampToValueAtTime(.055,t+.01);
        gain.gain.exponentialRampToValueAtTime(.0001,t+.24);
        osc.connect(gain).connect(audio.destination);
        osc.start(t);
        osc.stop(t+.25);
      });
    } catch { sound = false; toggleIcon("sound", "mute", "开启音效"); }
  }
  function toggleIcon(action, name, title) {
    const el = btn(action);
    el.title = title;
    el.setAttribute("aria-label", title);
    el.innerHTML = icon(name);
  }
  btn("full").hidden = !document.fullscreenEnabled;
  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement) toggleIcon("full","small","退出全屏");
    else toggleIcon("full","full","进入全屏");
  });
  function show(html, wide = false) {
    popup.classList.toggle("wide", wide);
    content.innerHTML = html;
    if (!popup.open) popup.showModal();
    content.scrollTop = 0;
  }
  function showLevel() {
    const choices = Object.entries(levels).map(([key,name],i) => {
      const stars = [0,1,2].map(n => `<span class="${n<=i ? "on":""}">${icon("star")}</span>`).join("");
      return `<button class="option" aria-pressed="${difficulty===key}" data-level="${key}">
        <span class="rank-stars">${stars}</span><span><strong>${name}</strong><small>${tips[key]}</small></span>
        <span class="select-dot">${icon("check")}</span></button>`;
    });
    show(heading("训练模式") + `<p class="intro">选择本局三名 AI 对手的难度</p>
      ${choices.join("")}<div class="actions">${button("start","开始对局")}</div>`);
  }
  function showSeed() {
    show(heading("对局种子") + `<p class="intro">留空时每局随机洗牌。输入相同的种子可重现牌序。</p>
      <input id="seedInput" aria-label="对局种子" maxlength="36" autocomplete="off" placeholder="随机">
      <div class="actions">${button("random","恢复随机","outline")}${button("saveSeed","确定")}</div>`);
    $("#seedInput").value = fixedSeed;
    $("#seedInput").focus();
  }
  function changeSeed(value) {
    fixedSeed = value.trim();
    $("#seedText").textContent = fixedSeed ? "种子 · " + fixedSeed : "随机种子";
    popup.close();
  }
  function showRules() {
    const B = G.BUILD;
    const table = Array.from({length:Math.max(C.damage.baseByRound.length,B.goldByRound.length)}).map((_,i,arr) =>
      `<tr><td>第 ${i+1} 轮${i===arr.length-1?"起":""}</td>${[1,2,3,4].map(r=>`<td>−${G.damageFor(i+1,r)} / +${G.goldFor(i+1,r)}</td>`).join("")}</tr>`
    ).join("");
    const ai = C.ai;
    show(heading("玩法说明") + `<div class="rules">
      <h3>在个人上限内争取高分</h3>
      <p>每人 ${C.initialHp} 萝卜点。开局从 52 张牌里分得 ${C.deckSize} 张作私有牌库，免费选一项初始祝福。每轮把自己的整副牌洗匀，改造和祝福都保留。</p>
      <h3>抽牌或停牌</h3>
      <p>每回合依次公开选择，全部提交后一起翻牌。<b>停牌</b>后本轮不能再抽。人类每次有 ${C.decisionSeconds} 秒，超时自动停牌。打开弹窗或切到后台会暂停计时。</p>
      <p>2 至 10 按面值，J、Q、K 均算 10。A 优先算 11，超限逐张降为 1。上限初始 ${C.limit}，可受祝福与附术影响。仍超限即<b>爆牌</b>，自动停牌并输掉本轮。抽空牌库或手牌达到 ${C.handLimit} 张会自动停牌。裁军只保留最新 ${B.blessings.r95.handLimit} 张手牌，可继续抽。临时牌仅当轮使用。</p>
      <h3>结算与构筑</h3>
      <p>所有人停牌后，从起始座位开始结算。额外点数在此时加入，可以突破上限。未爆牌的最高分免扣，并列第一同样免扣。其余玩家按轮次和排名扣萝卜点，归零淘汰。留到最后者获胜。</p>
      <p>每人每局有 ${B.freeRefreshes} 次免费刷新。每轮另发金块。首店专售祝福，首次购买祝福仅需 ${B.discountPrice} 金块。普通祝福占用 ${B.slots} 个槽位之一，附加祝福不占槽，均不能替换。花 ${B.refreshCost} 金块可刷新，已锁定的商品跨店保留。牌包随机 ${B.packChoices} 选 1，改造从最多 ${B.modChoices} 张牌中选一张。随机变化再从 ${B.randomChoices} 项中选一项。</p>
      <details><summary>祝福图鉴与触发时机</summary>
       ${[...new Set(Object.values(B.blessings).map(d=>d.group))].map(g=>`<details><summary>${g}</summary>
        ${Object.values(B.blessings).filter(d=>d.group===g).map(d=>`<p><b>${d.id}　${d.name}</b>　${d.desc}<br><small>${d.timing}</small></p>`).join("")}</details>`).join("")}
       <p>可选花色由获得者指定。多彩可匹配四种花色。</p>
      </details>
      <details><summary>四种附术</summary>
        <p><b>多彩</b> 永久视作任意花色。<b>回溯</b> 每次抽到可从本轮手牌丢弃。二者跨轮保留。</p>
        <p><b>王国</b> 本轮上限 +${B.kingdomLimit}。<b>黄金</b> 获得 ${B.goldFoil} 金块。二者抽到即消耗，牌本身保留。</p>
      </details>
      <details><summary>3.0 近似值，待替换</summary>
        <p>每格为扣除的萝卜点 / 发放的金块。商店价格、折扣、刷新费、商品数量与权重、牌包张数和随机改造范围均为近似值。</p>
        <table><thead><tr><th>轮次</th><th>第一</th><th>第二</th><th>第三</th><th>第四</th></tr></thead><tbody>${table}</tbody></table>
        <p>起始标识首轮随机，每轮按下、左、上、右顺时针传给下一位存活者，标识持有者先行动、先结算。同一时机按祝福获得${C.triggerOrder==="reverse"?"的逆序":"的先后顺序"}执行。同分并列${C.skipTiedPlaces?"，后续名次跳号，如 1、1、3、4":"，后续名次不跳号"}。爆牌均按本轮人数对应的末位扣点。末轮若全员同时归零，最后这批玩家并列获胜。</p>
        <p>变形获得及进店时永久提升上限。回溯先于爆牌拦截。命结把超出上限的部分设为当前点数。复生和暴君加上限后仍超限时继续检查下一项拦截。首店锁定超过 ${B.shopSize-B.packSlots} 个祝福时，优先保留锁定的商品。</p>
        <p>AI 的停牌基准为 ${ai.easy.threshold}、${ai.normal.threshold}、${ai.hard.threshold} 点，随上限与构筑调整。三人偏移为 ${ai.profiles.map(p=>p.offset>0?"+"+p.offset:p.offset).join("、")}。困难档还评估对手点数和萝卜点。设置见 src/config.js 的 CONFIG、BUILD。</p>
      </details>
      <button class="text-btn" data-act="tests">运行规则自测 ${icon("right")}</button>
    </div>`,true);
  }
  function showTests() {
    const results = window.SelfTest.run();
    const passed = results.filter(r=>r.ok).length;
    show(heading("规则自测") + `<p class="intro">${passed} 项通过 · ${results.length-passed} 项失败</p>` +
      results.map(r => `<div class="test-row ${r.ok?"":"fail"}">${icon(r.ok?"check":"close")}${r.name}${r.ok?"":" "+r.error}</div>`).join("") +
      `<div class="actions">${button("rules","返回玩法说明","purple")}</div>`, true);
  }

  // 存档包含引擎随机源位置。飞牌坐标是瞬时表现，恢复时直接显示逻辑阶段。
  const saveKey = "moon-rabbit.v3", market = createMarket({
    G, getGame:()=>game, icon, avatar, show, heading, button, changed:route
  });
  const review=createReview({G,getGame:()=>game,heading,show,button,icon,avatar});
  let storageOK = true, saved = null, requestMode = null;
  try { saved = localStorage.getItem(saveKey); } catch { storageOK = false; }
  btn("resume").hidden = !saved;
  function checkpoint() {
    if (!game) return;
    if (game.phase==="gameOver") review.remember(game);
    saved = game.phase==="gameOver" ? null : JSON.stringify({
      state:G.serialize(game), fixedSeed, time:stage==="choosing"?timeLeft:null
    });
    try {
      if (saved) localStorage.setItem(saveKey,saved);
      else localStorage.removeItem(saveKey);
      storageOK = true;
    } catch { storageOK = false; }
    btn("resume").hidden = !saved;
  }
  window.addEventListener("pagehide",checkpoint);
  document.addEventListener("visibilitychange",()=>{if (document.hidden) checkpoint();});
  function resume() {
    try {
      const record = JSON.parse(saved);
      const state = G.restore(record.state);
      if (!state.build) throw new Error("旧版存档");
      changeSeed(record.fixedSeed || "");
      launch(state,record.time);
    } catch (err) {
      console.warn(err);
      show(heading("无法继续") + '<p class="prompt-body">这份存档无法读取，可返回模式选择重新开局。</p>');
    }
  }
  function requestStart(mode) {
    if (!saved) return start(mode);
    requestMode = mode;
    show(heading("开启新对局") + `<p class="prompt-body">开始新对局会覆盖尚未结束的存档。</p>
      <div class="actions">${button("resume","继续存档","outline")}${button("fresh","开始新局")}</div>`);
  }
  function start(mode) {
    launch(G.createGame({mode,difficulty,build:true,seed:fixedSeed || Math.random().toString(36).slice(2,10).toUpperCase()}));
  }
  function launch(state, savedMilliseconds) {
    popup.close();
    game = state;
    difficulty=state.difficulty;
    $("#menu").hidden = true;
    $("#gameHead").hidden = $("#game").hidden = false;
    document.body.classList.add("playing");
    $("#modeName").textContent = game.mode==="training"?"训练模式":"好友同乐";
    $("#levelName").textContent = game.mode==="training"?levels[difficulty]:"本地热座";
    $("#currentSeed").textContent = "种子 " + game.seed;
    $("#currentSeed").title = game.seed;
    window.scrollTo(0,0);
    route("",false,savedMilliseconds);
  }
  function route(message="",deal=false,savedTime=null) {
    if (pendingFrame) cancelAnimationFrame(pendingFrame);
    pendingFrame = 0;
    clearMotion();
    stage="build";
    while (G.actor(game)!==null && !game.players[G.actor(game)].human) {
      if (!G.autoBuild(game)) throw new Error("AI 未能完成构筑操作");
    }
    const id=G.actor(game), build=id!==null;
    $(".felt").hidden=build;
    $("#atelier").hidden=!build;
    if (build) {
      const p=game.players[id];
      $("#roundName").textContent="第 "+game.round+" 轮";
      $("#turnName").textContent=({draft:"初始祝福",shop:"轮间商店",rewind:"回溯"})[game.phase];
      $("#limit").textContent="上限 "+(game.phase==="shop"?G.nextLimit(p):p.limit);
      $("#recent").innerHTML=game.events.slice(-2).reverse().map(eventHTML).join("");
      market.render(message);
      checkpoint();
    } else if (game.phase==="choosing") {
      if (deal) { tone("deal"); beginDeal(); }
      else beginTurn(savedTime);
    } else if (game.phase==="roundEnd" || game.phase==="gameOver") {
      stage="result";
      render();
      showResult();
    } else {
      stage=game.phase==="ready"?"ready":"show";
      remaining=stage==="ready"?pace.reveal:pace.showLast;
      render();
      runClock();
    }
  }
  function home() {
    popup.close();
    if (pendingFrame) cancelAnimationFrame(pendingFrame);
    pendingFrame = 0;
    clearMotion();
    checkpoint();
    game = null;
    $("#menu").hidden = false;
    $("#gameHead").hidden = $("#game").hidden = true;
    document.body.classList.remove("playing");
    window.scrollTo(0,0);
  }
  function confirmLeave(restarting) {
    if (game.phase==="gameOver") return restarting ? start(game.mode) : home();
    const title = restarting?"重开一局":"返回模式选择";
    const tip = restarting?"重新选择初始祝福，当前牌库、金块和进度会清空。":storageOK?
      "对局已自动保存。回到主菜单后可继续本局。":"浏览器禁用了本地保存。只能在本页继续，关闭或刷新后进度会丢失。";
    show(heading(title) + `<p class="prompt-body">${tip}</p>
      <div class="actions">${button("close","继续对局","outline")}${button(restarting?"again":"leave","确定")}</div>`);
  }

  // 仅在此处驱动时间。弹窗、页面切到后台时冻结进度，返回后从剩余时间继续。
  // 每次重开都会撤销旧帧，避免上一局的 AI 回调影响新局。
  function runClock() {
    if (pendingFrame) cancelAnimationFrame(pendingFrame);
    lastTick = performance.now();
    pendingFrame = requestAnimationFrame(tick);
  }
  function beginTurn(savedTime=null) {
    stage = "choosing";
    guard = 0;
    aiWait = pace.aiFirst;
    timeLeft = savedTime ?? C.decisionSeconds * 1000;
    render();
    runClock();
  }
  function decide(id, action, timeout=false) {
    if (!G.submit(game,id,action,timeout)) return;
    if (game.phase==="ready") {
      stage = "ready";
      remaining = pace.reveal;
    } else if (game.mode==="hotseat") {
      guard = pace.handoff;
      timeLeft = C.decisionSeconds * 1000;
    }
    render();
  }
  function tick(timestamp) {
    pendingFrame = 0;
    const delta = Math.max(0,timestamp-lastTick);
    lastTick = timestamp;
    if (!game || stage==="result" || stage==="build") return;
    if (!popup.open && !document.hidden) advance(delta);
    if (!pendingFrame && stage!=="result" && stage!=="build") pendingFrame = requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange",()=>{ lastTick = performance.now(); });
  popup.addEventListener("close",()=>{ lastTick = performance.now(); });
  function advance(ms) {
    if (motion) {
      advanceMotion(ms);
      return;
    }
    if (stage==="choosing") {
      if (guard>0) {
        guard -= ms;
        if (guard<=0) renderControls();
        return;
      }
      const human = G.currentHuman(game);
      if (human!==null) {
        timeLeft -= ms;
        if (timeLeft<=0) {
          decide(human,"stand",true);
          return;
        }
        paintTime();
      }
      if (game.mode==="training" && (aiWait-=ms)<=0) {
        const next = game.players[G.currentActor(game)];
        if (next && !next.human) decide(next.id, G.aiDecision(game,next.id));
        aiWait = pace.aiGap;
      }
    } else if ((remaining-=ms)<=0) {
      if (stage==="ready") {
        beginDraw();
      } else if (game.phase==="rewind") {
        route();
      } else if (game.phase==="settling") {
        G.settle(game);
        stage = "result";
        render();
        tone("end");
        showResult();
      } else beginTurn();
    }
  }
  // 动画与决策计时共用 tick。牌库只绘制背面，开牌前既不生成牌面，也不提前算分。
  const backHTML = (level=0) =>
    `<span class="back" aria-hidden="true" style="--level:${Math.min(level,10)}"><i>${icon("star")}</i></span>`;
  const backs = n => Array.from({length:n},(_,i)=>backHTML(i)).join("");
  function deckHTML(p,n) {
    return `<div class="deck" title="${p.name}的私有牌库" aria-label="${p.name}的私有牌库">
      <div class="pile">${backs(n)}</div>
      <span class="deck-tag" aria-hidden="true">${avatar(p.id)}<b>${n}</b></span>
    </div>`;
  }

  // 短促的纸张摩擦声与落牌同步，独立于牌局的带种子随机源。
  let paperSound;
  function paper() {
    if (!sound || !audio || audio.state!=="running") return;
    if (!paperSound) {
      paperSound = audio.createBuffer(1,Math.floor(audio.sampleRate*.075),audio.sampleRate);
      const wave = paperSound.getChannelData(0);
      let prev = 0;
      for (let i=0; i<wave.length; i++) {
        const t = i/wave.length;
        prev = .69*prev + .31*(Math.random()*2-1);
        wave[i] = prev*Math.min(1,t*45)*Math.exp(-5*t);
      }
    }
    const s = audio.createBufferSource(), gain = audio.createGain();
    s.buffer = paperSound;
    gain.gain.value = stage==="dealing" ? .23 : .32;
    s.connect(gain).connect(audio.destination);
    s.start();
  }
  function clearMotion() {
    motion = null;
    layer.replaceChildren();
    $(".felt").classList.remove("dealing");
  }
  const clamp01 = k => Math.min(1,Math.max(0,k));
  const lerp = (a,b,k) => a + (b-a)*k;
  const smooth = k => k*k*(3-2*k);

  // 读出桌面的真实几何位置，包括随手牌数改变的扇面与双排布局。
  function measure(el,origin) {
    const rect = el.getBoundingClientRect(), style = getComputedStyle(el);
    const matrix = new DOMMatrixReadOnly(style.transform==="none"?undefined:style.transform);
    return {
      x: rect.left + rect.width/2 - origin.left,
      y: rect.top + rect.height/2 - origin.top,
      w: parseFloat(style.width),
      angle: Math.atan2(matrix.b,matrix.a)*180/Math.PI
    };
  }
  function deckTop(deck,n,origin) {
    const pos = measure(deck,origin);
    pos.y -= pos.w*.009*Math.min(10,Math.max(0,n-1));
    pos.angle = parseFloat(getComputedStyle(deck).getPropertyValue("--spin"));
    return pos;
  }
  function measurePaths() {
    const origin = layer.getBoundingClientRect();
    if (stage==="dealing") {
      const shoe = measure($("#shoe"),origin);
      for (const f of motion.flights) {
        const height = Math.ceil((1-f.order/motion.flights.length)*10);
        f.from = {...shoe, y:shoe.y-shoe.w*.009*(height-1)};
        f.to = deckTop(f.deck,f.index+1,origin);
      }
    } else {
      for (const f of motion.flights) {
        f.from = deckTop(f.deck,f.stock,origin);
        f.to = measure(f.target,origin);
      }
    }
    motion.resized = false;
  }
  // 切换全屏或旋转设备后，重新定位尚在飞行中的牌。
  new ResizeObserver(()=>{
    if (motion) motion.resized = true;
  }).observe($(".felt"));

  function fly(f,k) {
    if (!f.el) {
      f.el = document.createElement("div");
      f.el.className = "flight";
      f.el.dataset.owner = f.id;
      f.el.innerHTML = backHTML();
      layer.append(f.el);
    }
    const from = f.from, to = f.to;
    const deal = stage==="dealing";
    const u = deal ? 1-Math.pow(1-k,1.65) : smooth(k);
    const lift = Math.sin(k*Math.PI);
    // 发牌时轻轻滑落。抽牌则往桌心绕一个小弧线，避开各家的头像和点数。
    const arc = lift*from.w;
    const x = lerp(from.x,to.x,u) + (deal ? 0 : [0,.36,0,-.36][f.id]*arc);
    const y = lerp(from.y,to.y,u) + (deal ? -.23 : [-.3,0,.3,0][f.id])*arc;
    const turn = lerp(from.angle,to.angle,u) + lift*(deal?15:-8)*(f.id%2?-1:1);
    const flip = deal ? 0 : (smooth(clamp01((k-.20)/.60))-(motion.flipped?1:0))*180;
    const zoom = lerp(from.w,to.w,u)*(1+lift*(deal ? .055 : .15))/120;
    f.el.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${turn}deg) scale(${zoom}) perspective(720px) rotateY(${flip}deg)`;
  }
  function beginDeal() {
    clearMotion();
    if (reduceMotion.matches) return beginTurn();
    stage = "dealing";
    $(".felt").classList.add("dealing");
    render();
    layer.innerHTML = `<div id="shoe"><div class="pile">${backs(10)}</div></div>`;
    // 这里回放发牌顺序，不另行洗牌。淘汰的座位没有牌库。
    const flights = [];
    const players = G.order(game).map(id=>game.players[id]);
    const longest = Math.max(...players.map(p=>p.deck.length));
    for (let index=0;index<longest;index++) {
      for (const p of players) {
        if (index>=p.deck.length) continue;
        const seat = $(`[data-seat="${p.id}"]`);
        flights.push({
          id:p.id,seat,index,order:flights.length,deck:seat.querySelector(".deck"),
          start:pace.dealStart + flights.length*pace.dealGap
        });
      }
    }
    motion = {time:0,flights,shoe:$("#shoe .pile"),landed:0};
    measurePaths();
    runClock();
  }
  function landCard(f) {
    f.el?.remove();
    f.done = true;
    f.deck.querySelector(".pile").insertAdjacentHTML("beforeend",backHTML(f.index));
    const stock = f.index+1;
    f.deck.querySelector(".deck-tag b").textContent = stock;
    const label = f.seat.querySelector(".stock");
    label.querySelector("span").textContent = stock;
    label.setAttribute("aria-label",`牌库剩余 ${stock} 张`);
    motion.landed++;
  }
  function playDeal() {
    const {time,flights,shoe} = motion;
    let launched=0, landed=false;
    for (const f of flights) {
      if (time<f.start) break;
      launched++;
      if (f.done) continue;
      const k = (time-f.start)/pace.dealFlight;
      if (k>=1) { landCard(f); landed=true; }
      else fly(f,k);
    }
    if (landed) paper();
    const depth = Math.ceil((1-launched/flights.length)*10);
    while (shoe.childElementCount>depth) shoe.lastElementChild.remove();
    if (motion.landed===flights.length) {
      clearMotion();
      beginTurn();
    }
  }

  function beginDraw() {
    const ids = game.players.filter(p=>p.choice==="draw").map(p=>p.id);
    if (reduceMotion.matches || !ids.length) {
      G.reveal(game);
      finishDraw(ids);
      return;
    }
    const origin = layer.getBoundingClientRect();
    const oldHands = ids.map(id=>Array.from(
      document.querySelectorAll(`[data-seat="${id}"] .hand .poker`),el=>measure(el,origin)));
    stage = "drawing";
    render();
    const shifts = [];
    const flights = ids.map((id,i)=>{
      const seat = $(`[data-seat="${id}"]`);
      seat.querySelectorAll(".hand .poker").forEach((el,j)=>{
        shifts.push({el,from:oldHands[i][j],to:measure(el,origin)});
      });
      return {
        id,stock:game.players[id].deck.length,deck:seat.querySelector(".deck"),
        target:seat.querySelector(".landing")
      };
    });
    motion = {time:0,flights,ids,shifts,flipped:false};
    measurePaths();
    paper();
    playDraw();
  }
  function playDraw() {
    const {time,flights,ids,shifts} = motion;
    const k = clamp01(time/pace.drawFlight);
    // 当所有牌同时侧立时，逻辑层统一开牌。此前只有匿名牌背。
    if (k>=.5 && !motion.flipped) {
      G.reveal(game);
      motion.flipped = true;
      for (const f of flights) f.el.innerHTML = cardHTML(game.players[f.id].lastDraw || game.players[f.id].hand.at(-1),0,1);
    }
    if (k>=1) {
      paper();
      finishDraw(ids);
      return;
    }
    const offset = 1-smooth(clamp01(k/.76));
    for (const {el,from,to} of shifts) {
      el.style.translate = `${(from.x-to.x)*offset}px ${(from.y-to.y)*offset}px`;
      el.style.rotate = `${(from.angle-to.angle)*offset}deg`;
      el.style.scale = lerp(1,from.w/to.w,offset);
    }
    for (const f of flights) fly(f,k);
  }
  function finishDraw(ids) {
    clearMotion();
    stage = "show";
    remaining = game.phase==="settling"?pace.showLast:pace.showCards;
    tone(ids.some(i=>game.players[i].status==="bust")?"bust":"draw");
    render();
  }
  function advanceMotion(ms) {
    motion.time += ms;
    if (motion.resized) measurePaths();
    if (stage==="dealing") playDeal();
    else playDraw();
  }

  // 每位玩家只显示已开出的牌和私有牌库剩余张数。
  function pipArt(rank, suit) {
    const dark = "#17222a", red = "#c62237", blue = "#254f88", gold = "#ffc94c", cream = "#fff6dc";
    const ink = "♥♦".includes(suit) ? red : dark;
    const shape = {
      "♥": "M0 10C-2 7-10 1-10-4A5.4 5.4 0 0 1 0-7A5.4 5.4 0 0 1 10-4C10 1 2 7 0 10Z",
      "♦": "M0-11Q4-4 9 0Q4 4 0 11Q-4 4-9 0Q-4-4 0-11Z",
      "♠": "M0-11C-2-8-10-3-10 1A5.5 5.5 0 0 0-1 5Q-1 8-5 11H5Q1 8 1 5A5.5 5.5 0 0 0 10 1C10-3 2-8 0-11Z",
      "♣": "M-3-1A5.35 5.35 0 1 1 3-1A5.4 5.4 0 1 1 1 6Q2 9 5 11H-5Q-2 9-1 6A5.4 5.4 0 1 1-3-1Z"
    }[suit];
    const pip = (x,y,s=Number(rank)>=9 ? .9 : 1) => `<path transform="translate(${x} ${y}) scale(${s * (y>70?-1:1)})" fill="${ink}" stroke="none" d="${shape}"/>`;
    let art = "";
    const n = Number(rank);
    if (rank==="A") art = pip(50,70,2.45);
    else if (n) {
      const rows = n<6 ? [21,119] : n<9 ? [21,70,119] : [21,54,86,119];
      for (const y of rows) art += n<4 ? pip(50,y) : pip(33,y)+pip(67,y);
      if (n===7 || n===8) art += pip(50,45);
      if (n===8) art += pip(50,95);
      if (n===10) art += pip(50,37)+pip(50,103);
      else if (n%2 && n!==7) art += pip(50,70);
    } else {
      // 对称的宫廷牌，上半幅绕牌心旋转后成为下半幅。
      const q = rank==="Q", k = rank==="K";
      const path = (fill,d) => `<path fill="${fill}" d="${d}"/>`;
      const hair = q ? gold : k ? cream : "#ac5733";
      const coat = ink===red ? red : blue, sash = ink===red ? blue : red;
      const figure =
        path(coat,"M24 70V61L43 48H56L76 58V70Z") +
        path(gold,"M24 67L43 50L48 54L31 70H24Z M76 58L65 51L59 57L74 70H76Z") +
        path(hair,"M37 26L62 25L65 39Q64 46 69 48Q66 56 60 51Q56 55 49 50Q42 56 38 51Q34 52 32 47Q39 43 37 26Z") +
        path("#ffe0af","M41 26H59V39L61 41L58 43Q56 50 49 50L40 42Q36 36 41 35Z") +
        path(hair,"M40 40Q32 35 39 26L58 25Q55 31 45 33Q47 39 40 40Z") +
        path("none","M48 34L53 33M56 33L59 34M55 35L54 39L56 40M51 43H55M37 46L41 42") +
        path(dark,"M49 36L52 35V37H50ZM57 35L59 36L58 37H57Z") +
        (k ? path(cream,"M42 40Q47 44 51 41L55 42L58 41L60 44L58 44Q58 55 51 58Q42 53 42 40ZM48 45Q53 48 56 45M47 49L50 54M54 49L53 54") : "") +
        (q ? path(red,"M50 43Q53 46 56 43L53 42Z") : "") +
        (rank==="J" ? path(red,"M35 25Q32 10 54 14L64 19L60 25Z") + path(gold,"M42 21Q28 23 27 13Q40 11 42 21Z")
          : path(gold,"M37 26L34 14L43 20L49 12L55 20L64 14L61 26Z")) +
        path(gold,"M36 23H62V28H36Z") + path(sash,"M44 25L49 21L54 25L49 29Z") +
        path(sash,"M28 54L36 51L65 70H49Z") +
        path(gold,"M46 61L52 55L58 61L52 67Z M29 66L34 61L38 65L33 69Z") +
        path(red,"M50 61L52 59L54 61L52 63Z") +
        (q ? path("#408456","M29 40L31 58L28 58ZM29 53Q22 51 25 46ZM30 49Q31 43 35 44Z") +
             path(red,"M29 34Q33 29 33 36Q39 38 33 41Q31 46 29 41Q21 41 26 36Q24 30 29 34Z") +
             path(gold,"M27 37L30 35L33 38L29 40Z")
           : path("#bcdbeb","M27 47V25L30 18L33 25V47ZM30 26V44") +
             path(gold,"M25 46H35V50H32V59H28V50H25Z")) +
        path("#ffe0af","M25 54L32 52Q36 54 33 60L25 61ZM26 57L32 56") +
        pip(69,20,.54);
      art = `<g stroke="${dark}" stroke-width="1.13" stroke-linejoin="round" stroke-linecap="round">
        <rect x="23" y="10" width="54" height="120" fill="${cream}"/>
        ${figure}<g transform="rotate(180 50 70)">${figure}</g>
      </g>`;
    }
    return `<svg class="pip-art" aria-hidden="true" viewBox="0 0 100 140">${art}</svg>`;
  }
  function cardHTML(c,i,n) {
    const order = i-(n-1)/2;
    const row = Math.floor(i/5), rows = Math.ceil(n/5);
    const place = `style="--i:${order};--arc:${order*order};--pos:${i%5};--row:${row-(rows-1)/2};--spread:${Math.min(.54,1.04/Math.max(1,rows-1))}"`;
    if (!c) return `<span class="landing" aria-hidden="true" ${place}></span>`;
    const red = c.suit==="♥" || c.suit==="♦";
    const foil = c.drawFoil || c.foil;
    const label = G.describe(c)+" · "+c.source+(foil&&!c.foil?" · "+G.BUILD.foils[foil]+"（已用）":"");
    const corner = `<b>${c.rank}</b><em>${c.suit}</em>`;
    return `<span class="poker${red?" red":""}" role="img" aria-label="${label}" title="${label}" ${place}>
      ${pipArt(c.rank,c.suit)}${c.temporary?'<small class="temp-mark">临</small>':""}${c.pips!==(c.rank==="A"?11:Number(c.rank)||10)?`<small class="pip-mark">${c.pips}点</small>`:""}${foil?`<small class="foil ${foil}">${G.BUILD.foils[foil]}</small>`:""}
      <span class="corner">${corner}</span><span class="corner bottom">${corner}</span>
    </span>`;
  }
  function status(p) {
    if (p.status==="bust") return "爆牌";
    if (p.status==="out") return "已淘汰";
    if (p.status==="stood") return p.deck.length?"已停牌":"牌库已空";
    if (stage==="dealing") return "发牌中";
    if (stage==="drawing" && p.choice==="draw") return "抽牌中";
    if (p.choice) return p.choice==="draw"?"已选抽牌":"已选停牌";
    if (stage==="show") return "已开牌";
    if (!p.human) return G.currentActor(game)===p.id?"思考中":"等待中";
    return p.id===G.currentHuman(game)?"决策中":"等待中";
  }
  // 座位固定，按下、左、上、右顺时针交接。牌背只表达张数，不读取未翻开的牌。
  function seatHTML(p,active) {
    const direction = ["south","west","north","east"][p.id];
    const drawing = stage==="drawing" && p.choice==="draw";
    const n = p.hand.length + Number(drawing);
    const stock = stage==="dealing" ? 0 : p.deck.length - Number(drawing);
    let cards = p.hand.map((c,i)=>cardHTML(c,i,n)).join("");
    if (drawing) cards += cardHTML(null,n-1,n);
    if (!n && p.status!=="active") cards = `<span class="eliminated">${p.status==="out"?"第 "+p.eliminatedRound+" 轮淘汰":"未抽牌"}</span>`;
    const marker = p.id===game.starter ? `<span class="starter" title="先行动、先结算，下一轮顺时针传递">${icon("star")}起始</span>`:"";
    const risk = active && p.human ? `<output class="bust-risk" hidden>爆牌概率：<b>${Math.round(G.bustRisk(p,game)*100)}%</b></output>` : "";
    return `<article data-seat="${p.id}" class="seat ${direction} ${p.status}${active?" current-player":""}${p.choice?" picked":""}" aria-label="${p.name}">
      <div class="identity" title="手牌 ${p.hand.length}/${p.handLimit} · 已抽 ${p.drawn.length} · 已弃 ${p.discarded.length}">
        ${avatar(p.id)}
        <div class="player-meta">
          <div class="player-name"><strong>${p.name}</strong>${marker}</div>
          <div class="resources">
            <span class="health" aria-label="${p.hp} 萝卜点" title="剩余萝卜点">${icon("carrot")}${p.hp}</span>
            <span class="stock" aria-label="牌库剩余 ${stock} 张" title="个人牌库剩余张数">${icon("stack")}<span>${stock}</span></span>
          </div>
        </div>
        <div class="info">
          <strong class="points" title="手牌点数 / 个人上限">${p.points}<small> / ${p.limit}</small></strong>
          <span class="state">${status(p)}</span>
        </div>
      </div>
      <div class="hand n${n}${n>=6?" many":""}" style="--gaps:${Math.max(1,n-1)}">${cards}</div>
      ${p.status==="out"?"":deckHTML(p,stock)}
      ${risk}
    </article>`;
  }
  function paintTime() {
    const seconds = Math.max(0,Math.ceil(timeLeft/1000));
    const clock = $(".count");
    clock.style.setProperty("--angle",timeLeft/(C.decisionSeconds*1000)*360+"deg");
    clock.classList.toggle("urgent",seconds<=5);
    if ($("#seconds").textContent!==String(seconds)) $("#seconds").textContent = seconds;
  }
  function renderControls() {
    const id = G.currentHuman(game);
    $("#limit").textContent = "上限 " + game.players[id??G.currentActor(game)??0].limit;
    const isHuman = stage==="choosing" && id!==null;
    const done = stage==="result";
    const ready = isHuman && guard<=0;
    btn("draw").disabled = btn("stand").disabled = !ready;
    const risk = $(".bust-risk");
    if (risk) risk.hidden = !ready;
    $("#inputs").hidden = done;
    $("#viewResult").hidden = !done;
    $(".count").hidden = !isHuman;
    let prompt, hint;
    if (isHuman) {
      prompt = game.mode==="training"?"轮到你了":"轮到"+game.players[id].name;
      hint = game.players[id].bonus ? "结算额外 +"+game.players[id].bonus : "超时自动停牌";
      paintTime();
    } else if (stage==="choosing") {
      prompt = game.players[0].status==="out"?"你已淘汰 · 观战中":"等待对手决策";
      hint = "本回合提交完毕后统一开牌";
    } else if (stage==="dealing") {
      const previous=game.history.at(-1)?.starter;
      const first=game.players[game.starter].name;
      prompt = previous==null?"发牌 · "+first+"先行动":"起始位　"+game.players[previous].name+" → "+first;
      hint = "";
    } else if (stage==="drawing") {
      prompt = "抽牌中";
      hint = "即将统一开牌";
    } else if (stage==="ready") {
      prompt = "全员已决策";
      hint = "准备开牌";
    } else if (stage==="show") {
      prompt = "统一开牌";
      hint = game.phase==="settling"?"本轮即将结算":game.phase==="rewind"?"等待回溯选择":"即将进入下一回合";
    } else {
      prompt = game.phase==="gameOver"?"对局结束":"本轮结束";
      hint = "可查看本轮记录和结算";
    }
    if ($("#prompt").textContent!==prompt) $("#prompt").textContent = prompt;
    $("#hint").textContent = hint;
    if (isHuman) {
      const value = document.createElement("span");
      value.textContent = "当前 " + game.players[id].points + " 点";
      $("#hint").prepend(value);
    }
  }
  function eventHTML(e) {
    return `<p class="entry ${e.type}"><time>${e.round} 轮 · ${e.turn} 回合</time><span>${e.text.replaceAll("&","&amp;").replaceAll("<","&lt;")}</span></p>`;
  }
  function render() {
    const id = stage==="choosing"?G.currentActor(game):null;
    $("#roundName").textContent = "第 " + game.round + " 轮";
    $("#turnName").textContent = "第 " + (game.turn-(stage==="show" && game.phase==="choosing"?1:0)) + " 回合";
    $("#table").innerHTML = game.players.map(p=>seatHTML(p,p.id===id)).join("");
    $("#recent").innerHTML = game.events.slice(-2).reverse().map(eventHTML).join("");
    renderControls();
    checkpoint();
  }
  function showLog() {
    show(heading("对局记录") + `<p class="intro log-seed"></p><div class="history">${game.events.map(e=>e.type==="chain"?review.chain(e):eventHTML(e)).join("")}</div>`,true);
    $(".log-seed").textContent = "种子 " + game.seed;
    content.scrollTop = content.scrollHeight;
  }
  function resultRows(final) {
    if (final) return game.finalRanks.map(r=>{
      const p = game.players[r.id];
      const detail = r.rank===1 ? (game.winners.length>1?"并列获胜":"胜者") : `第 ${r.eliminatedRound} 轮淘汰`;
      return `<div class="result-row ${r.rank===1?"first":""}">
         <strong>${r.rank===1 ? icon("crown") : r.rank}</strong>
         <div>${avatar(r.id)}<b>${p.name}</b></div>
         <span>${detail}</span><span class="remaining">${icon("carrot")}${r.hp}</span>
       </div>`;
    }).join("");
    const rows = game.lastResults.map(r=>{
      const p=game.players[r.id];
      return `<tr class="${r.rank===1?"winner":""}">
        <th>${r.rank}　${p.name}</th><td>${r.points}/${r.limit}</td><td>+${r.bonus}</td>
        <td>${r.bust?'<b class="bad">爆牌</b>':`<b>${r.total}</b>`}</td>
        <td><span class="loss">${r.loss?"−"+r.loss:"免扣"}</span>　${r.hp}</td>
        <td title="排名 +${r.income}，其他来源 +${r.gold-r.income}">+${r.gold}</td></tr>`;
    }).join("");
    const breakdown = game.lastResults.map(r=>{
      const p = game.players[r.id];
      const cards = p.hand.map((c,i)=>`<span>${c.suit}${c.rank}（${r.values[i]}）</span>`).join(" ");
      return `<div><strong>${p.name}</strong><div>${cards || "未留牌"}
        <p>${r.rewrite!=null?"改写后 · ":""}手牌 ${r.points} 点 · 额外 +${r.bonus} 点 · 排名金块 +${r.income} · 其他金块 +${r.gold-r.income}</p></div></div>`;
    }).join("");
    return `<table class="tallies"><thead><tr><th>名次</th><th>牌 / 限</th><th>额外</th>
       <th>总分</th><th>扣点 / 剩余</th><th>金块</th></tr></thead><tbody>${rows}</tbody></table>
       <p class="fine">金块含排名、祝福与附术收益 · 扣点与发放为近似数值</p>
       <details class="last-round breakdown"><summary>展开每张牌的计分与金块来源</summary>${breakdown}</details>`;
  }
  function showResult() {
    const final = game.phase==="gameOver";
    const won = game.lastResults.filter(r=>r.rank===1).map(r=>r.id);
    const top = final?game.winners:won;
    const eliminated = game.lastResults.filter(r=>r.hp===0).map(r=>game.players[r.id].name);
    const title = final?"最终名次":`第 ${game.round} 轮结算`;
    const sub = top.length ? top.map(id=>game.players[id].name).join("、")+
      (top.length>1?"并列":"")+(final?"赢得整局":"获胜") : "全员爆牌，均按末位扣点";
    let extra = "";
    if (final) {
      extra = `<details class="last-round"><summary>查看第 ${game.round} 轮明细</summary>${resultRows(false)}</details>`;
    } else if (eliminated.length) extra = `<p class="lost">${eliminated.join("、")}的萝卜点归零，已淘汰</p>`;
    const next = game.players.some(p=>p.human && p.hp>0)?"进入商店":"观战下一轮";
    const actions = final ? button("leave","模式选择","outline")+button("review","整局复盘","outline")+button("again","重开一局") : button("next",next+" "+icon("right"));
    show(heading(title) + `<p class="intro win-text">${sub}</p>
      <div class="ranking">${resultRows(final)}</div>${extra}<div class="actions">${actions}</div>`,true);
  }
  const actions = {
    training:showLevel, hotseat:()=>requestStart("hotseat"), start:()=>requestStart("training"),
    resume, fresh:()=>start(requestMode), library:()=>market.inspect(G.actor(game)??G.currentHuman(game)??0),
    review:()=>review.open(), lastReplay:()=>review.open(true),
    rules:showRules, tests:showTests, log:showLog, result:showResult, seed:showSeed,
    random:()=>changeSeed(""), saveSeed:()=>changeSeed($("#seedInput").value),
    close:()=>popup.close(), home:()=>confirmLeave(false), restart:()=>confirmLeave(true),
    leave:home, again:()=>start(game.mode), next:()=>{
      if (!G.nextRound(game)) return;
      popup.close();
      route("",true);
    },
    sound:()=>{
      sound = !sound;
      toggleIcon("sound",sound?"sound":"mute",sound?"关闭音效":"开启音效");
      if (sound) tone("click");
    },
    full:async()=>{
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch { btn("full").hidden=true; }
    }
  };
  document.addEventListener("click", e=>{
    const el = e.target.closest("button");
    if (!el || el.disabled) return;
    const {act,level} = el.dataset;
    if (act!=="sound") tone("click");
    if (el.dataset.review) return review.click(el);
    if (el.dataset.market) return market.click(el);
    if (level) {
      difficulty = level;
      document.querySelectorAll("[data-level]").forEach(opt=>opt.setAttribute("aria-pressed",opt===el));
    } else if (act==="draw" || act==="stand") {
      const id = G.currentHuman(game);
      if (id!==null && stage==="choosing" && guard<=0) decide(id,act);
    } else actions[act]?.();
  });
  document.addEventListener("keydown", e=>{
    if (e.isComposing || e.repeat) return;
    if (e.key==="Enter" && e.target.id==="seedInput") actions.saveSeed();
  });
})();
