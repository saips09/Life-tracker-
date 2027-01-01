import { Slot } from '../lib/types';

/**
 * Lift Log AI's offline food library: about 300 common foods with typical values for one
 * serving. Values are rounded estimates from public nutrition labels and USDA-style
 * averages; every item stays editable before it is logged.
 *
 * Row format: name | aliases | serving | grams (or ml) per serving | kcal | protein | carbs | fat | tags
 *   serving: "<amount> <unit>", e.g. "1 piece", "1 cup", "100 g"
 *   tags:    B/L/D/S = usual slot, sb = Starbucks tall/grande/venti sizing, sz = small/medium/large sizing
 */
const ROWS = `
Egg|eggs,boiled egg,hard boiled egg,whole egg|1 piece|50|72|6.3|0.4|4.8|B
Scrambled eggs|scrambled egg|1 piece|60|91|6.1|1|6.7|B
Fried egg|fried eggs,sunny side up|1 piece|46|90|6.3|0.4|6.8|B
Egg white|egg whites|1 piece|33|17|3.6|0.2|0.1|B
Omelette|omelet,2 egg omelette|1 serving|122|190|13|2|14|B
Masala omelette|masala omelet,indian omelette|1 serving|130|210|13|4|15|B
Oatmeal|oats,porridge,oatmeal cooked|1 cup|234|166|5.9|28|3.6|B
Overnight oats|overnight oat|1 cup|240|300|12|45|8|B
Granola|granola cereal|0.5 cup|60|280|6|36|12|B
Cereal|corn flakes,cornflakes,breakfast cereal|1 cup|30|110|2|25|0.2|B
Cheerios|cheerio|1 cup|28|100|3|20|2|B
Pancake|pancakes,hotcake|1 piece|77|175|5|22|7|B
Waffle|waffles,eggo|1 piece|75|218|6|25|11|B
French toast|french toasts|1 slice|65|150|5|16|7|B
Bagel|plain bagel|1 piece|105|280|11|55|1.5|B
Bagel with cream cheese|bagel cream cheese|1 piece|135|380|12|56|11|B
Cream cheese|philadelphia|1 tbsp|15|50|1|0.8|5|B
Croissant|butter croissant|1 piece|57|231|4.7|26|12|B
Muffin|blueberry muffin|1 piece|113|426|6|58|19|B
English muffin|english muffins|1 piece|57|134|4.4|26|1|B
White bread|bread,toast,white toast|1 slice|28|75|2.6|14|1|B
Whole-wheat toast|whole wheat bread,wheat toast,brown bread,multigrain toast|1 slice|32|80|4|14|1.1|B
Sourdough bread|sourdough,sourdough toast|1 slice|50|130|5|25|1|B
Avocado toast|avo toast|1 slice|120|260|6|24|16|B
Peanut butter toast|pb toast|1 slice|60|270|9|18|17|B
Butter|salted butter|1 tbsp|14|102|0.1|0|11.5|
Ghee|clarified butter|1 tbsp|13|112|0|0|12.7|
Peanut butter|pb|1 tbsp|16|94|3.5|3.5|8|S
Almond butter|almond spread|1 tbsp|16|98|3.4|3|9|S
Nutella|chocolate hazelnut spread|1 tbsp|19|100|1|11|6|S
Jam|jelly,fruit jam|1 tbsp|20|56|0.1|14|0|
Honey|raw honey|1 tbsp|21|64|0.1|17|0|
Maple syrup|syrup,pancake syrup|1 tbsp|20|52|0|13|0|
Sugar|white sugar|1 tsp|4|16|0|4|0|
Bacon|bacon strip,bacon rashers|1 slice|8|43|3|0.1|3.3|B
Sausage|breakfast sausage,sausage link|1 piece|25|85|4|0.5|7.5|B
Hash brown|hashbrown,hash browns|1 piece|56|140|1.5|15|8|B
Greek yogurt|greek yoghurt,plain greek yogurt,fage|1 cup|227|146|20|8|3.8|B
Greek yogurt with berries|yogurt with berries,yogurt bowl|1 cup|250|240|20|28|5|B
Yogurt|yoghurt,curd,dahi,plain yogurt|1 cup|245|150|8.5|11.4|8|
Cottage cheese|paneer cottage cheese|0.5 cup|113|98|11|3.4|4.3|S
Milk|whole milk,glass of milk|1 cup|244|149|7.7|11.7|7.9|
Skim milk|nonfat milk,fat free milk|1 cup|245|83|8.3|12|0.2|
2% milk|reduced fat milk,low fat milk|1 cup|244|122|8|12|4.8|
Oat milk|oatly|1 cup|240|120|3|16|5|
Almond milk|unsweetened almond milk|1 cup|240|30|1|1|2.5|
Soy milk|soya milk|1 cup|243|105|6.3|12|3.6|
Chocolate milk|choc milk|1 cup|250|208|8|26|8.5|S
Protein shake|whey shake,protein drink,whey protein,protein smoothie|1 serving|300|180|30|8|3|S
Whey protein|whey,protein powder,scoop of protein|1 scoop|31|120|24|3|1.5|S
Smoothie|fruit smoothie|1 cup|250|180|3|40|1|S
Banana|bananas|1 piece|118|105|1.3|27|0.4|S
Apple|apples|1 piece|182|95|0.5|25|0.3|S
Orange|oranges|1 piece|131|62|1.2|15|0.2|S
Mango|mangoes,mangos|1 cup|165|99|1.4|25|0.6|S
Grapes|grape|1 cup|151|104|1.1|27|0.2|S
Strawberries|strawberry|1 cup|152|49|1|12|0.5|S
Blueberries|blueberry|1 cup|148|84|1.1|21|0.5|S
Watermelon|water melon|1 cup|152|46|0.9|11.5|0.2|S
Pineapple|pineapple chunks|1 cup|165|82|0.9|22|0.2|S
Pear|pears|1 piece|178|101|0.6|27|0.2|S
Peach|peaches|1 piece|150|59|1.4|14|0.4|S
Kiwi|kiwis,kiwifruit|1 piece|69|42|0.8|10|0.4|S
Dates|date,medjool dates|1 piece|24|66|0.4|18|0|S
Raisins|raisin|0.25 cup|40|120|1.2|32|0.2|S
Avocado|avocados|1 piece|150|240|3|13|22|
Almonds|almond|1 oz|28|165|6|6|14|S
Cashews|cashew,kaju|1 oz|28|157|5.2|8.6|12.4|S
Peanuts|peanut,groundnuts|1 oz|28|161|7.3|4.6|14|S
Walnuts|walnut|1 oz|28|185|4.3|3.9|18.5|S
Pistachios|pistachio|1 oz|28|159|5.7|7.7|12.8|S
Trail mix|mixed nuts,nut mix|0.25 cup|38|175|5|16|11|S
Protein bar|quest bar,clif builders,rxbar|1 piece|60|210|20|23|7|S
Granola bar|nature valley,cereal bar|1 piece|42|190|3|29|7|S
Clif bar|clif|1 piece|68|250|10|44|5|S
Kind bar|kind|1 piece|40|200|6|16|15|S
Rice cake|rice cakes|1 piece|9|35|0.7|7.3|0.3|S
Popcorn|air popped popcorn|1 cup|8|31|1|6.2|0.4|S
Movie popcorn|buttered popcorn,theater popcorn|1 serving|130|600|9|62|36|S|sz
Potato chips|chips,crisps,lays|1 oz|28|152|2|15|10|S
Tortilla chips|nachos chips,doritos|1 oz|28|140|2|18|7|S
Pretzels|pretzel|1 oz|28|108|2.9|22.5|0.8|S
Crackers|cracker,saltines|5 piece|15|65|1.4|11|1.7|S
Hummus|houmous|2 tbsp|30|70|2|4|5|S
Dark chocolate|chocolate|1 oz|28|170|2.2|13|12|S
Chocolate bar|snickers,kitkat,hershey bar,candy bar|1 piece|50|250|4|31|12|S
Chocolate chip cookie|cookie,cookies|1 piece|30|160|2|22|8|S
Oreo|oreos|1 piece|11|53|0.5|8.3|2.3|S
Brownie|brownies|1 piece|56|230|3|31|11|S
Donut|doughnut,glazed donut|1 piece|60|250|3|31|12|S
Ice cream|icecream,vanilla ice cream|0.5 cup|66|137|2.3|16|7.3|S
Frozen yogurt|froyo|0.5 cup|72|110|3|19|3|S
Cheesecake|cheese cake|1 slice|125|400|7|32|28|S
Cake|chocolate cake,birthday cake|1 slice|95|350|4|50|15|S
Apple pie|pie|1 slice|125|300|2.5|43|14|S
Gulab jamun|gulab jamuns|1 piece|40|150|2|22|6|S
Jalebi|jalebis|1 piece|30|150|1|20|7.5|S
Kheer|rice pudding,payasam|0.5 cup|125|180|5|28|6|S
Ladoo|laddu,besan ladoo|1 piece|40|180|3.5|20|10|S
Barfi|burfi,kaju katli|1 piece|30|130|2.5|16|6.5|S
White rice|rice,steamed rice,plain rice,basmati rice,chawal|1 cup|158|205|4.3|45|0.4|L
Brown rice|brown rice cooked|1 cup|195|216|5|45|1.8|L
Fried rice|egg fried rice,chicken fried rice|1 cup|198|333|12|42|12|D
Jeera rice|cumin rice|1 cup|160|240|4.5|44|5|L
Biryani|chicken biryani,biriyani|1 cup|200|350|15|45|12|D
Veg biryani|vegetable biryani|1 cup|200|300|7|50|8|D
Lemon rice|chitranna|1 cup|170|260|4.5|45|7|L
Curd rice|thayir sadam,yogurt rice|1 cup|200|230|6|38|6|L
Pulao|pulav,veg pulao|1 cup|180|260|5|44|7|L
Quinoa|quinoa cooked|1 cup|185|222|8|39|3.6|L
Pasta|spaghetti,penne,noodles cooked,macaroni|1 cup|140|220|8|43|1.3|D
Spaghetti bolognese|spaghetti with meat sauce,bolognese|1 serving|400|650|32|80|20|D
Mac and cheese|macaroni and cheese,mac n cheese|1 cup|200|380|15|44|16|D
Alfredo pasta|fettuccine alfredo,alfredo|1 cup|200|420|12|40|23|D
Lasagna|lasagne|1 piece|250|375|22|33|17|D
Ramen|instant ramen,instant noodles,maggi|1 serving|80|380|8|52|14|D
Pho|beef pho|1 bowl|650|420|30|55|8|D
Pad thai|padthai|1 serving|350|600|22|80|22|D
Lo mein|chow mein,hakka noodles|1 cup|200|310|12|42|11|D
Roti|chapati,chapatti,phulka|1 piece|40|120|3|18|3.5|L
Paratha|parantha|1 piece|80|260|5|36|10|B
Aloo paratha|potato paratha|1 piece|120|300|6|42|12|B
Naan|nan|1 piece|90|260|9|45|5|D
Garlic naan|garlic nan|1 piece|100|300|9|48|8|D
Butter naan|butter nan|1 piece|100|320|8|46|11|D
Puri|poori|1 piece|30|110|2|12|6|B
Bhatura|bhature|1 piece|80|300|6|38|14|L
Dosa|plain dosa|1 piece|100|170|4|29|4|B
Masala dosa|masala dose|1 piece|200|390|8|55|15|B
Idli|idly|1 piece|40|58|2|12|0.4|B
Vada|medu vada|1 piece|50|150|4.5|15|8.5|B
Sambar|sambhar|1 cup|240|160|8|25|3.5|L
Coconut chutney|chutney|2 tbsp|30|70|0.8|3|6.5|
Upma|rava upma|1 cup|200|250|6|36|9|B
Poha|kanda poha|1 cup|160|270|5|45|8|B
Uttapam|uthappam|1 piece|140|230|6|36|7|B
Pesarattu|moong dosa|1 piece|120|180|9|25|5|B
Dal|daal,dhal,lentils,dal tadka,yellow dal|1 cup|240|230|13|33|6|L
Dal makhani|dal makhni,black dal|1 cup|240|340|14|34|17|D
Chana masala|chole,chickpea curry,chhole|1 cup|240|300|12|40|11|L
Rajma|kidney bean curry,rajma masala|1 cup|240|260|12|38|7|L
Dal, rice and salad|dal rice|1 serving|450|560|22|92|10|L
Rajma chawal|rajma rice|1 serving|400|480|17|80|9|L
Chole bhature|chole bhatura|1 serving|350|650|18|80|28|L
Paneer curry|paneer masala,paneer sabzi|1 cup|240|370|17|17|27|D
Palak paneer|saag paneer|1 cup|240|340|16|14|25|D
Paneer butter masala|paneer makhani,butter paneer|1 cup|240|420|16|18|32|D
Paneer tikka|paneer tikka dry|1 serving|150|300|18|8|22|D
Paneer|cottage cheese indian|100 g|100|265|18|3.6|20|
Matar paneer|mutter paneer|1 cup|240|330|15|20|22|D
Chicken curry|chicken masala,chicken gravy,murgh curry|1 cup|240|300|28|9|17|D
Butter chicken|murgh makhani,chicken makhani|1 cup|240|440|30|14|30|D
Chicken tikka masala|tikka masala,ctm|1 cup|240|400|30|15|25|D
Chicken tikka|chicken tikka dry,tandoori chicken tikka|1 serving|150|250|35|5|10|D
Tandoori chicken|tandoori|1 piece|150|260|35|4|11|D
Chicken 65|chicken sixty five|1 serving|150|380|26|14|25|D
Chicken korma|korma|1 cup|240|450|30|14|30|D
Goat curry|mutton curry,lamb curry|1 cup|240|380|30|8|25|D
Keema|kheema,mutton keema,chicken keema|1 cup|240|380|30|10|24|D
Fish curry|fish masala,machli curry|1 cup|240|280|26|8|15|D
Egg curry|anda curry,egg masala|1 cup|240|300|16|12|20|D
Aloo gobi|alu gobi|1 cup|200|180|4.5|22|9|L
Bhindi masala|okra,bhindi|1 cup|160|180|3.5|14|13|L
Baingan bharta|eggplant bharta|1 cup|200|180|4|16|12|D
Mixed veg curry|vegetable curry,sabzi,subzi,veg curry|1 cup|200|200|5|20|11|L
Aloo sabzi|potato curry,aloo curry|1 cup|200|220|4|30|10|L
Samosa|samosas|1 piece|100|260|4.5|30|14|S
Pakora|pakoras,bhaji,onion bhaji,bajji|1 piece|25|75|1.8|6|5|S
Pani puri|golgappa,puchka|6 piece|120|220|4|36|7|S
Pav bhaji|pao bhaji|1 serving|300|450|10|60|18|L
Vada pav|wada pav|1 piece|140|300|7|42|12|S
Bhel puri|bhel|1 cup|100|250|6|40|8|S
Dhokla|khaman dhokla|1 piece|40|65|2.5|10|1.8|S
Raita|cucumber raita|0.5 cup|120|70|3.5|6|3.5|
Masala chai|chai,indian tea,milk tea,chai tea|1 cup|240|100|3|14|4|B
Black coffee|coffee,americano,drip coffee,brewed coffee|1 cup|240|5|0.3|0|0|
Filter coffee|south indian coffee,kaapi|1 cup|200|110|3.5|14|4.5|B
Green tea|tea,black tea|1 cup|240|2|0|0.5|0|
Lassi|sweet lassi|1 cup|250|260|8|40|7|S
Mango lassi|mango lassi|1 cup|250|300|8|50|7|S
Buttermilk|chaas,chhaas|1 cup|240|100|8|12|2.2|
Coconut water|nariyal pani|1 cup|240|46|1.7|9|0.5|
Orange juice|oj,juice|1 cup|248|112|1.7|26|0.5|B
Apple juice|apple juice box|1 cup|248|114|0.2|28|0.3|
Coke|coca cola,cola,soda,pepsi,soft drink|1 can|355|140|0|39|0|
Diet coke|coke zero,diet soda,pepsi zero|1 can|355|0|0|0|0|
Sprite|7up,lemon lime soda|1 can|355|140|0|38|0|
Red Bull|redbull,energy drink|1 can|250|110|0|28|0|
Monster|monster energy|1 can|473|210|0|54|0|
Gatorade|sports drink,powerade|1 bottle|591|140|0|36|0|
Beer|lager,ipa|1 can|355|153|1.6|13|0|
Wine|red wine,white wine|1 glass|150|125|0.1|4|0|
Water|sparkling water,lacrima|1 cup|240|0|0|0|0|
Starbucks latte|latte,caffe latte,cafe latte|1 grande|473|190|13|19|7|B|sb
Starbucks oat latte|oat milk latte,oatmilk latte|1 grande|473|270|3|37|11|B|sb
Starbucks cappuccino|cappuccino|1 grande|473|140|10|14|5|B|sb
Starbucks flat white|flat white|1 grande|354|220|12|18|11|B|sb
Starbucks caramel macchiato|caramel macchiato,macchiato|1 grande|473|250|10|35|7|B|sb
Starbucks mocha|caffe mocha,mocha|1 grande|473|370|14|43|15|B|sb
Starbucks white chocolate mocha|white mocha|1 grande|473|430|15|54|18|B|sb
Starbucks pumpkin spice latte|psl,pumpkin spice latte|1 grande|473|390|14|52|14|B|sb
Starbucks chai tea latte|chai latte|1 grande|473|240|8|45|4.5|B|sb
Starbucks matcha latte|matcha latte,green tea latte|1 grande|473|240|12|34|7|B|sb
Starbucks cold brew|cold brew|1 grande|473|5|0|0|0|B|sb
Starbucks vanilla sweet cream cold brew|sweet cream cold brew|1 grande|473|110|1|14|5|B|sb
Starbucks iced coffee|iced coffee|1 grande|473|80|0|20|0|B|sb
Starbucks caramel frappuccino|frappuccino,frappe,caramel frap|1 grande|473|380|5|54|16|S|sb
Starbucks mocha frappuccino|mocha frap|1 grande|473|370|5|52|15|S|sb
Starbucks strawberry refresher|refresher,pink drink|1 grande|473|100|0|22|0|S|sb
Starbucks hot chocolate|hot chocolate,hot cocoa|1 grande|473|370|14|43|16|S|sb
Starbucks americano|caffe americano|1 grande|473|15|1|2|0|B|sb
Starbucks egg bites|egg bites,sous vide egg bites|2 piece|130|300|19|9|20|B
Starbucks bacon gouda sandwich|bacon gouda|1 piece|125|360|19|34|16|B
Starbucks spinach feta wrap|spinach feta wrap|1 piece|155|290|20|34|8|B
Starbucks cake pop|cake pop|1 piece|43|170|2|23|8|S
Starbucks croissant|butter croissant starbucks|1 piece|68|260|5|29|14|B
Dunkin iced coffee|dunkin coffee|1 medium|710|160|2|33|2.5|B|sz
Dunkin donut|dunkin donuts glazed|1 piece|71|260|3|33|12|S
Espresso|espresso shot,shot of espresso|1 piece|30|3|0.1|0.5|0|
Chicken nuggets|nuggets,nugget,mcnuggets,chicken mcnuggets|1 piece|16|45|2.3|2.6|2.8|L
Chick-fil-A nuggets|chick fil a nuggets,cfa nuggets|1 piece|14|31|3.3|1.1|1.4|L
Chick-fil-A sandwich|chick fil a chicken sandwich,cfa sandwich|1 piece|183|420|29|41|18|L
Chick-fil-A waffle fries|cfa fries|1 medium|125|420|5|45|24|L|sz
Big Mac|bigmac|1 piece|219|590|25|46|34|L
Quarter Pounder|quarter pounder with cheese,qpc|1 piece|200|520|30|42|26|L
McChicken|mc chicken|1 piece|143|400|14|39|21|L
Filet-O-Fish|filet o fish,fish sandwich|1 piece|142|390|16|39|19|L
Egg McMuffin|egg mcmuffin|1 piece|137|310|17|30|13|B
McDonald's fries|mcdonalds fries,mcd fries|1 medium|111|320|5|43|15|L|sz
French fries|fries,chips fries,fry|1 medium|117|365|4|48|17|L|sz
Sweet potato fries|sweet potato fry|1 medium|110|300|3|40|14|L|sz
Onion rings|onion ring|1 serving|100|410|5|44|24|L
Hamburger|burger,cheeseburger,beef burger|1 piece|200|540|28|40|29|L
Veggie burger|veg burger,beyond burger,impossible burger|1 piece|200|480|22|44|24|L
Whopper|burger king whopper|1 piece|270|670|31|54|40|L
Chicken sandwich|fried chicken sandwich,popeyes sandwich|1 piece|200|600|28|50|32|L
Grilled chicken sandwich|grilled chicken burger|1 piece|200|400|35|40|10|L
Hot dog|hotdog,frank|1 piece|98|290|10|24|17|L
Pepperoni pizza|pepperoni,pizza pepperoni|1 slice|110|310|13|33|14|D
Pepperoni pizza (2 slices)|two slices pepperoni|1 serving|220|620|26|66|28|D
Cheese pizza|pizza,margherita,margherita pizza,pizza slice|1 slice|107|285|12|36|10|D
Veggie pizza|vegetable pizza|1 slice|110|260|11|34|9|D
Domino's pizza|dominos pizza,dominos|1 slice|110|290|12|36|11|D
Chicken burrito|burrito,chipotle burrito|1 piece|500|780|44|82|28|D
Chipotle burrito bowl|burrito bowl,chipotle bowl|1 bowl|500|650|42|60|24|L
Chipotle chips and guac|chips and guac,chips guac|1 serving|200|770|10|60|54|S
Taco|tacos,beef taco|1 piece|100|200|9|15|11|D
Chicken taco|chicken tacos|1 piece|100|180|12|15|7|D
Taco Bell crunchwrap|crunchwrap supreme,crunchwrap|1 piece|254|530|16|71|21|L
Quesadilla|chicken quesadilla|1 piece|200|530|28|40|28|D
Nachos|loaded nachos|1 serving|250|650|18|60|38|S
Subway sandwich|sub,subway,footlong|6 inch|225|400|24|46|12|L|sz
Turkey sandwich|turkey sub|1 piece|230|480|32|46|16|L
Grilled cheese|grilled cheese sandwich|1 piece|120|370|13|28|22|L
Club sandwich|club sandwich|1 piece|250|590|33|43|31|L
PB&J sandwich|peanut butter and jelly sandwich,pbj|1 piece|100|350|12|44|15|L
Ham sandwich|ham and cheese sandwich|1 piece|150|350|20|33|15|L
Egg sandwich|egg and cheese sandwich,breakfast sandwich|1 piece|150|380|17|30|20|B
Wrap|chicken wrap|1 piece|230|480|28|45|20|L
Falafel wrap|falafel|1 piece|250|550|15|65|25|L
Shawarma|chicken shawarma|1 piece|300|600|35|50|28|L
Gyro|gyros|1 piece|300|600|28|50|30|L
Kebab|seekh kebab,kabab,kebob|1 piece|60|150|10|2|11|D
Fried chicken|kfc,fried chicken piece,chicken drumstick fried|1 piece|120|320|24|11|20|D
Chicken wings|wings,buffalo wings,hot wings|1 piece|32|90|8|0.5|6|D
Chicken tenders|tenders,chicken strips,chicken fingers|1 piece|45|120|9|7|6|L
Popcorn chicken|popcorn chicken kfc|1 cup|100|300|15|18|18|S
Orange chicken|panda express orange chicken|1 serving|162|490|25|51|23|D
General Tso's chicken|general tso|1 cup|200|520|24|48|26|D
Kung pao chicken|kung pao|1 cup|200|430|28|20|26|D
Sushi roll|california roll,maki,sushi|1 piece|30|45|1.5|7|1|D
Salmon roll|salmon maki,salmon avocado roll|1 piece|32|50|2.5|7|1.3|D
Nigiri|salmon nigiri,tuna nigiri|1 piece|35|60|3.5|9|1|D
Poke bowl|poke|1 bowl|450|600|35|70|18|L
Spring roll|spring rolls,egg roll|1 piece|64|150|3.5|15|8|S
Dumplings|dumpling,momo,momos,potstickers,gyoza|1 piece|30|60|3|6|2.5|S
Grilled chicken breast|chicken breast,grilled chicken,chicken|100 g|100|165|31|0|3.6|L
Grilled chicken breast (6 oz)|6 oz chicken breast|1 serving|170|280|53|0|6|L
Chicken thigh|chicken thighs|1 piece|110|230|26|0|14|D
Rotisserie chicken|roast chicken|100 g|100|190|28|0|8|D
Chicken rice bowl|chicken and rice bowl,grilled chicken rice bowl|1 bowl|450|650|45|75|15|L
Steak|beef steak,ribeye,sirloin|100 g|100|270|26|0|18|D
Ground beef|minced beef,beef mince|100 g|100|250|26|0|15|D
Pork chop|pork|100 g|100|230|26|0|14|D
Salmon|salmon fillet,grilled salmon|100 g|100|208|20|0|13|D
Salmon, quinoa and greens|salmon quinoa bowl|1 serving|400|620|42|48|26|D
Tuna|canned tuna,tuna can|1 can|142|160|36|0|1.5|L
Tuna salad|tuna mayo|0.5 cup|100|190|16|2|13|L
Shrimp|prawns,prawn|100 g|100|99|24|0.2|0.3|D
Tilapia|white fish,cod|100 g|100|128|26|0|2.7|D
Tofu|firm tofu|100 g|100|144|17|3|8.7|D
Tofu stir-fry|tofu stir fry|1 serving|350|450|24|40|20|D
Tempeh|tempeh block|100 g|100|192|20|7.6|11|D
Chickpeas|chana,garbanzo beans|1 cup|164|269|14.5|45|4.2|L
Black beans|beans|1 cup|172|227|15|41|0.9|L
Edamame|soybeans|1 cup|155|188|18|14|8|S
Garden salad|salad,green salad,side salad|1 bowl|150|60|2.5|10|1|L
Caesar salad|caesar|1 bowl|200|360|10|15|30|L
Chicken Caesar salad|chicken caesar|1 bowl|300|470|35|15|30|L
Greek salad|greek salad bowl|1 bowl|250|280|7|13|23|L
Cobb salad|cobb|1 bowl|350|550|35|10|42|L
Salad dressing|ranch,ranch dressing,dressing|2 tbsp|30|130|0.4|2|13|
Olive oil|oil,cooking oil|1 tbsp|14|119|0|0|13.5|
Mayonnaise|mayo|1 tbsp|14|94|0.1|0.1|10|
Ketchup|tomato ketchup|1 tbsp|17|17|0.2|4.5|0|
Cheese|cheddar,cheddar cheese,cheese slice|1 slice|28|113|7|0.4|9.3|
Mozzarella|mozzarella cheese|1 oz|28|85|6|1|6|
Parmesan|parmesan cheese|1 tbsp|5|21|1.9|0.2|1.4|
Broccoli|broccoli florets|1 cup|91|31|2.6|6|0.3|D
Spinach|palak|1 cup|30|7|0.9|1.1|0.1|D
Carrot|carrots|1 piece|61|25|0.6|6|0.1|S
Cucumber|cucumbers|1 cup|104|16|0.7|3.8|0.1|S
Tomato|tomatoes|1 piece|123|22|1.1|4.8|0.2|
Corn|sweet corn,corn on the cob|1 cup|145|125|4.7|27|2|D
Green beans|beans green|1 cup|125|44|2.4|10|0.4|D
Mixed vegetables|veggies,vegetables,steamed vegetables|1 cup|150|80|4|15|0.5|D
Baked potato|potato,potatoes|1 piece|173|161|4.3|37|0.2|D
Mashed potatoes|mashed potato|1 cup|210|237|4|35|9|D
Sweet potato|sweet potatoes,shakarkandi|1 piece|130|112|2|26|0.1|D
Tomato soup|soup|1 cup|248|170|4|22|7|D
Chicken noodle soup|chicken soup|1 cup|248|90|6|10|2.5|D
Lentil soup|dal soup|1 cup|248|180|12|28|2.5|D
Chili|beef chili,chili con carne|1 cup|253|300|23|28|11|D
Stew|beef stew|1 cup|245|240|18|16|11|D
Fish and chips|fish n chips|1 serving|400|840|35|80|42|D
Steak and potatoes|steak dinner|1 serving|450|750|50|40|42|D
Grilled cheese and tomato soup|soup and sandwich|1 serving|500|540|17|50|29|L
`;

export type FoodUnit =
  | 'piece' | 'slice' | 'cup' | 'tbsp' | 'tsp' | 'g' | 'oz' | 'ml' | 'bowl' | 'plate' | 'serving' | 'scoop'
  | 'glass' | 'can' | 'bottle' | 'inch' | 'tall' | 'grande' | 'venti' | 'small' | 'medium' | 'large';

export interface LibraryFood {
  name: string;
  aliases: string[];
  /** Amount and unit one row of values describes. */
  amount: number;
  unit: FoodUnit;
  /** Grams (or ml, for drinks) in that serving. */
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  slot?: Slot;
  /** 'sb' = Starbucks sizes (tall, grande, venti), 'sz' = small / medium / large. */
  sizing?: 'sb' | 'sz';
}

const SLOT: Record<string, Slot> = { B: 'Breakfast', L: 'Lunch', D: 'Dinner', S: 'Snack' };

export const LIBRARY: LibraryFood[] = ROWS.trim()
  .split('\n')
  .map((line) => {
    const [name, aliases, serving, grams, kcal, p, c, f, slot, sizing] = line.split('|');
    const [amount, unit] = serving.split(' ');
    return {
      name,
      aliases: aliases ? aliases.split(',').map((a) => a.trim()).filter(Boolean) : [],
      amount: Number(amount),
      unit: unit as FoodUnit,
      grams: Number(grams),
      kcal: Number(kcal),
      protein: Number(p),
      carbs: Number(c),
      fat: Number(f),
      slot: slot ? SLOT[slot] : undefined,
      sizing: sizing === 'sb' || sizing === 'sz' ? sizing : undefined,
    };
  });
