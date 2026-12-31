// Chains in Taiwan whose branches are on file under the English name, the Chinese one, or both. Made from the pairs in
// the app's own Taiwan lists. "Din Tai Fung" finds the branch that's only listed as 鼎泰豐, and the other way round.
import {key,trad} from './waypoints.mjs?v=146';
const list=`全家便利商店|FamilyMart
全家|FamilyMart
統一超商|7-Eleven
萊爾富|Hi-Life
OK超商|OK Mart
美廉社|Simple Mart
全聯福利中心|PX Mart
全聯|PX Mart
家樂福|Carrefour
家樂福超市|Carrefour Market
好市多|Costco
宜家家居|IKEA
寶雅|POYA
屈臣氏|Watsons
康是美|Cosmed
大樹藥局|Great Tree Pharmacy
星巴克|Starbucks
路易莎咖啡|Louisa Coffee
路易莎|Louisa Coffee
客美多咖啡|Komeda Coffee
85度C|85C Bakery Cafe
50嵐|50 Lan
清心福全|Ching Shin
迷客夏|Milksha
茶湯會|TP Tea
可不可熟成紅茶|Kebuke
大苑子|Dayungs
珍煮丹|Truedan
麻古茶坊|Macu
五桐號|WooTea
天仁茗茶|TenRen's Tea
春水堂人文茶館|Chun Shui Tang
春水堂|Chun Shui Tang
麥當勞|McDonald's
摩斯漢堡|MOS Burger
漢堡王|Burger King
肯德基|KFC
頂呱呱|TKK Fried Chicken
繼光香香雞|J&G Fried Chicken
必勝客|Pizza Hut
達美樂披薩|Domino's
達美樂|Domino's
八方雲集|Bafang Dumpling
鼎泰豐|Din Tai Fung
三商巧福|Mercuries Food
鬍鬚張|Formosa Chang
永和豆漿|Yonghe Soy Milk
四海遊龍|YuLoong
瓦城泰國料理|Thai Town
すき家|Sukiya
吉野家|Yoshinoya
松屋|Matsuya
大戶屋|Ootoya
薩莉亞|Saizeriya
壽司郎|Sushiro
藏壽司|Kura Sushi
爭鮮|Sushi Express
定食8|Teishoku 8
石二鍋|Shi Erguo
誠品書店|Eslite Bookstore
誠品|Eslite
迪卡儂|Decathlon
全國電子|E-Life Mall
燦坤3C|Tsannkuen 3C
台灣大哥大|Taiwan Mobile
國泰世華商業銀行|Cathay United Bank
台北富邦商業銀行|Taipei Fubon Bank
華南商業銀行|Hua Nan Commercial Bank
第一商業銀行|First Commercial Bank
永豐商業銀行|Bank SinoPac
彰化商業銀行|Chang Hwa Bank
中國信託商業銀行|CTBC Bank
元大商業銀行|Yuanta Commercial Bank
臺灣銀行|Bank of Taiwan
玉山商業銀行|E.Sun Commercial Bank
合作金庫商業銀行|Taiwan Cooperative Bank
臺灣土地銀行|Land Bank of Taiwan
台新國際商業銀行|Taishin International Bank`.split('\n').map(l=>{const [zh,en]=l.split('|');return {zh,en,zhKey:key(trad(zh)),enKey:key(en)};});
// The same chain in the other language, or null. A name still being typed counts from the fifth letter.
export function otherBrand(text){
 const q=key(trad(text));if(q.length<2)return null;const han=/\p{Script=Han}/u.test(q);
 const b=list.find(b=>q===(han?b.zhKey:b.enKey))||(!han&&q.length>4?list.find(b=>b.enKey.startsWith(q)):null);return b?{name:han?b.en:b.zh,typed:han?b.zh:b.en,latin:!han}:null;
}
