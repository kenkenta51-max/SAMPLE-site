const wines=[
 ['立山','たてやま','特別純米酒','やさしく香り、米の旨みはしっかり。刺身から焼き物まで、食事の間じゅう楽しみたい方へ。','軽快な旨み','白えびの刺身',1650,'立山酒造','https://www.sake-tateyama.com/product_category/tj-tateyama720/'],
 ['幻の瀧','まぼろしのたき','純米吟醸','まず酸味が立ち、あとから米の旨みが広がります。冷やした一杯と、燗にした一杯。温度で変わる表情も楽しめます。','すっきり、燗でまろやか','ぶり大根',1760,'皇国晴酒造','https://mabotaki.co.jp/product/stan/stan_05/'],
 ['立山 雨晴','あまはらし','純米大吟醸','山田錦を丁寧に磨いた、香りと旨みの釣り合いがよい一本。年の初めに家族で囲む食卓へ。','上品で香り豊か','寒ぶりのしゃぶしゃぶ',5500,'立山酒造','https://www.sake-tateyama.com/product_category/jd-tateyamaamaharashi720/'],
 ['三笑楽','さんしょうらく','純米酒','五箇山で醸す、麹の香りとほどよい酸味。温かい料理と合わせて、ぬる燗でコクをじっくりと。','ふくよかなコク','五箇山豆腐の田楽',1870,'三笑楽酒造','https://hokuriku-sake.com/products/detail/182'],
 ['銀盤 播州50','ぎんばん','純米大吟醸','山田錦を精米歩合50％まで磨いた純米大吟醸。のど越しのよさを楽しむなら、昆布の旨みを移した白身魚と。','さらりとした辛口','ひらめの昆布締め',1430,'銀盤酒造','https://ginban.co.jp/archives/products_category/cat01']
];
const sets=[
 {name:'富山の晩酌',ids:[0,4],text:'魚料理が好きな方へ。立山の軽快な旨みと、銀盤のすっと抜ける辛口を飲み比べ。'},
 {name:'冬の燗くらべ',ids:[1,3],text:'鍋を囲む二人へ。まろやかな幻の瀧と、コクのある三笑楽をぬる燗で。'},
 {name:'晴れの日の二本',ids:[2,1],text:'お世話になった方へ。香り豊かな雨晴と、冷酒でも燗でも楽しめる幻の瀧。'}
];
const items=wines.map(([name,,kind,,,,price],i)=>({name:name+' '+kind,price,ids:[i]}));
for(const set of sets) items.push({...set,price:set.ids.reduce((sum,i)=>sum+wines[i][6],550)});
const yen=n=>'¥'+n.toLocaleString('ja-JP');
const pack=ids=>'<div class="pack">'+ids.map(i=>'<img src="'+i+'.webp" alt="'+wines[i][0]+'">').join('')+'</div>';
