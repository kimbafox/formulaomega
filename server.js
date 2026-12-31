const http=require('http'),fs=require('fs'),crypto=require('crypto'),os=require('os')
const {track,grid,step,maps,drivers,launchAttempt,makeWeather,advanceWeather}=require('./motor')
process.chdir(__dirname)
// Keep the browser and physics engine on the same routes even in a file-only deployment.
const bundledRoutes={
  "Rusia": "x,y\r\n2536,1180\r\n2872,932\r\n2889,919\r\n2903,905\r\n2916,892\r\n2928,879\r\n2937,866\r\n2945,852\r\n2951,839\r\n2956,826\r\n2959,813\r\n2960,800\r\n2960,787\r\n2957,774\r\n2953,761\r\n2948,748\r\n2940,734\r\n2932,722\r\n2922,710\r\n2912,700\r\n2901,692\r\n2889,685\r\n2877,680\r\n2864,676\r\n2851,674\r\n2837,673\r\n2822,674\r\n2806,677\r\n2790,681\r\n2774,686\r\n2757,693\r\n2739,702\r\n2720,712\r\n2512,840\r\n2494,851\r\n2478,863\r\n2463,874\r\n2449,886\r\n2437,897\r\n2426,908\r\n2416,919\r\n2408,930\r\n2402,941\r\n2396,951\r\n2392,962\r\n2390,972\r\n2389,983\r\n2389,993\r\n2390,1003\r\n2394,1013\r\n2395,1023\r\n2396,1033\r\n2395,1043\r\n2393,1053\r\n2390,1063\r\n2385,1073\r\n2380,1083\r\n2372,1093\r\n2364,1103\r\n2355,1113\r\n2344,1123\r\n2332,1133\r\n2319,1143\r\n2304,1153\r\n2288,1163\r\n2272,1173\r\n2255,1182\r\n2239,1191\r\n2224,1199\r\n2209,1206\r\n2195,1213\r\n2181,1219\r\n2168,1224\r\n2156,1228\r\n2144,1232\r\n2132,1235\r\n2122,1238\r\n2111,1239\r\n2102,1240\r\n2093,1241\r\n2084,1240\r\n2076,1240\r\n2069,1238\r\n2062,1235\r\n2056,1232\r\n2052,1228\r\n2047,1223\r\n2044,1218\r\n2041,1212\r\n2039,1204\r\n2038,1197\r\n2037,1188\r\n2038,1179\r\n2038,1169\r\n2040,1158\r\n2043,1147\r\n2046,1134\r\n2050,1122\r\n2052,1109\r\n2053,1098\r\n2052,1087\r\n2050,1076\r\n2046,1067\r\n2040,1058\r\n2032,1050\r\n2024,1042\r\n2013,1035\r\n2001,1029\r\n1987,1024\r\n1971,1019\r\n1954,1015\r\n1935,1012\r\n1915,1009\r\n1893,1007\r\n1871,1004\r\n1850,1000\r\n1830,995\r\n1810,990\r\n1790,983\r\n1771,975\r\n1752,966\r\n1734,957\r\n1716,946\r\n1699,935\r\n1682,922\r\n1665,909\r\n1649,895\r\n1634,880\r\n1619,863\r\n1389,593\r\n1374,576\r\n1359,561\r\n1343,547\r\n1326,533\r\n1309,520\r\n1292,508\r\n1274,498\r\n1255,488\r\n1236,478\r\n1217,470\r\n1197,463\r\n1177,456\r\n1156,451\r\n1134,446\r\n1113,442\r\n951,422\r\n930,420\r\n911,421\r\n892,422\r\n875,426\r\n859,431\r\n844,437\r\n830,446\r\n818,455\r\n807,467\r\n797,480\r\n789,494\r\n782,510\r\n776,528\r\n771,547\r\n768,568\r\n752,728\r\n749,749\r\n744,767\r\n739,784\r\n732,799\r\n724,812\r\n714,823\r\n704,832\r\n692,839\r\n680,844\r\n666,848\r\n650,849\r\n634,849\r\n617,847\r\n598,843\r\n578,837\r\n510,811\r\n490,805\r\n470,800\r\n451,796\r\n432,794\r\n414,793\r\n397,794\r\n380,796\r\n364,800\r\n349,805\r\n334,811\r\n320,819\r\n306,828\r\n293,839\r\n281,851\r\n270,864\r\n258,880\r\n248,895\r\n239,911\r\n230,927\r\n221,944\r\n214,962\r\n207,979\r\n201,998\r\n195,1016\r\n190,1036\r\n186,1055\r\n183,1075\r\n180,1096\r\n178,1117\r\n177,1139\r\n176,1161\r\n176,1207\r\n177,1228\r\n180,1247\r\n184,1265\r\n190,1281\r\n197,1295\r\n205,1308\r\n215,1319\r\n226,1329\r\n239,1337\r\n252,1343\r\n268,1347\r\n284,1350\r\n302,1352\r\n322,1352\r\n343,1350\r\n617,1306\r\n638,1302\r\n658,1296\r\n676,1289\r\n692,1280\r\n708,1271\r\n721,1260\r\n734,1249\r\n745,1236\r\n755,1221\r\n763,1206\r\n770,1189\r\n776,1172\r\n780,1153\r\n783,1133\r\n784,1111\r\n784,1049\r\n785,1027\r\n788,1007\r\n792,987\r\n796,969\r\n803,952\r\n810,935\r\n819,920\r\n829,906\r\n840,893\r\n853,880\r\n866,869\r\n882,859\r\n898,850\r\n915,842\r\n934,835\r\n954,829\r\n974,824\r\n993,820\r\n1011,817\r\n1030,815\r\n1047,814\r\n1065,814\r\n1082,815\r\n1098,817\r\n1114,820\r\n1130,824\r\n1145,829\r\n1160,835\r\n1174,842\r\n1188,850\r\n1202,859\r\n1214,869\r\n1226,880\r\n1238,891\r\n1248,903\r\n1256,915\r\n1264,928\r\n1272,942\r\n1278,956\r\n1282,972\r\n1286,987\r\n1290,1003\r\n1292,1020\r\n1292,1038\r\n1292,1056\r\n1292,1075\r\n1290,1094\r\n1286,1114\r\n1285,1133\r\n1285,1151\r\n1287,1167\r\n1290,1183\r\n1295,1197\r\n1302,1211\r\n1310,1223\r\n1320,1234\r\n1331,1244\r\n1344,1253\r\n1358,1261\r\n1374,1267\r\n1392,1273\r\n1411,1277\r\n1432,1281\r\n2056,1343\r\n2078,1345\r\n2099,1346\r\n2119,1347\r\n2139,1348\r\n2157,1348\r\n2175,1347\r\n2193,1346\r\n2210,1345\r\n2226,1343\r\n2241,1341\r\n2255,1338\r\n2269,1335\r\n2282,1331\r\n2295,1327\r\n2306,1322\r\n2318,1318\r\n2329,1312\r\n2341,1306\r\n2353,1299\r\n2366,1292\r\n2379,1285\r\n2393,1277\r\n2407,1268\r\n2422,1259\r\n2437,1249\r\n2452,1239\r\n2468,1228\r\n2484,1217\r\n2501,1205\r\n2518,1193\r\n",
  "China": "x,y\r\n953,1536\r\n2295,1536\r\n2317,1535\r\n2338,1534\r\n2358,1532\r\n2378,1530\r\n2397,1527\r\n2415,1523\r\n2433,1518\r\n2449,1514\r\n2465,1508\r\n2481,1502\r\n2495,1495\r\n2509,1487\r\n2522,1479\r\n2535,1470\r\n2546,1461\r\n2558,1451\r\n2567,1441\r\n2576,1431\r\n2584,1420\r\n2590,1410\r\n2596,1399\r\n2600,1388\r\n2603,1378\r\n2605,1366\r\n2606,1355\r\n2606,1344\r\n2604,1333\r\n2602,1321\r\n2598,1310\r\n2593,1298\r\n2588,1286\r\n2580,1274\r\n2573,1263\r\n2566,1252\r\n2558,1243\r\n2551,1234\r\n2543,1226\r\n2535,1219\r\n2526,1213\r\n2518,1207\r\n2509,1203\r\n2500,1199\r\n2491,1196\r\n2482,1193\r\n2472,1192\r\n2463,1191\r\n2453,1192\r\n2443,1192\r\n2434,1194\r\n2425,1196\r\n2418,1199\r\n2410,1202\r\n2404,1206\r\n2399,1210\r\n2394,1215\r\n2390,1221\r\n2387,1227\r\n2384,1233\r\n2382,1241\r\n2382,1248\r\n2381,1257\r\n2382,1266\r\n2383,1275\r\n2385,1285\r\n2385,1294\r\n2384,1303\r\n2382,1311\r\n2378,1319\r\n2372,1326\r\n2365,1332\r\n2356,1338\r\n2346,1342\r\n2334,1347\r\n2321,1351\r\n2306,1354\r\n2290,1356\r\n2272,1358\r\n2252,1359\r\n2231,1360\r\n1577,1360\r\n1555,1359\r\n1535,1357\r\n1516,1354\r\n1498,1351\r\n1481,1346\r\n1465,1340\r\n1450,1334\r\n1436,1326\r\n1423,1318\r\n1412,1308\r\n1401,1298\r\n1392,1287\r\n1384,1275\r\n1377,1262\r\n1370,1248\r\n1366,1232\r\n1362,1219\r\n1361,1206\r\n1361,1194\r\n1363,1184\r\n1366,1175\r\n1371,1167\r\n1378,1160\r\n1387,1154\r\n1397,1150\r\n1409,1146\r\n1423,1144\r\n1438,1143\r\n1455,1143\r\n1474,1144\r\n1495,1147\r\n1561,1157\r\n1581,1159\r\n1599,1160\r\n1615,1159\r\n1629,1157\r\n1641,1154\r\n1650,1149\r\n1658,1142\r\n1663,1135\r\n1666,1125\r\n1667,1115\r\n1666,1102\r\n1663,1089\r\n1657,1074\r\n1650,1058\r\n1640,1040\r\n1544,880\r\n1533,861\r\n1525,843\r\n1518,825\r\n1512,808\r\n1508,791\r\n1506,774\r\n1505,758\r\n1506,743\r\n1508,727\r\n1512,713\r\n1517,699\r\n1524,685\r\n1532,671\r\n1542,658\r\n1554,646\r\n1566,634\r\n1580,623\r\n1594,613\r\n1609,604\r\n1624,596\r\n1640,588\r\n1657,582\r\n1674,577\r\n1691,573\r\n1709,569\r\n1728,567\r\n1748,565\r\n1768,565\r\n1788,566\r\n1809,567\r\n1831,569\r\n2233,631\r\n2254,633\r\n2274,634\r\n2292,635\r\n2309,635\r\n2324,633\r\n2339,631\r\n2352,627\r\n2363,623\r\n2374,618\r\n2383,612\r\n2390,604\r\n2397,596\r\n2402,587\r\n2405,577\r\n2408,566\r\n2408,554\r\n2408,542\r\n2406,531\r\n2403,520\r\n2399,509\r\n2393,499\r\n2386,489\r\n2377,479\r\n2367,469\r\n2356,460\r\n2343,451\r\n2329,443\r\n2313,434\r\n2296,426\r\n2278,419\r\n2258,412\r\n2238,404\r\n2216,398\r\n2195,392\r\n2174,387\r\n2153,383\r\n2131,379\r\n2110,376\r\n2088,374\r\n2067,372\r\n2045,371\r\n2023,370\r\n2001,370\r\n1979,371\r\n1957,373\r\n1935,375\r\n1913,378\r\n1415,454\r\n1394,457\r\n1376,458\r\n1359,459\r\n1343,459\r\n1330,458\r\n1318,456\r\n1309,453\r\n1300,449\r\n1294,445\r\n1289,439\r\n1287,432\r\n1286,425\r\n1286,417\r\n1289,408\r\n1293,398\r\n1299,386\r\n1304,376\r\n1308,365\r\n1311,355\r\n1313,345\r\n1314,335\r\n1314,326\r\n1313,316\r\n1311,308\r\n1308,299\r\n1304,290\r\n1299,282\r\n1293,274\r\n1286,266\r\n1278,259\r\n1269,252\r\n1259,244\r\n1249,238\r\n1239,234\r\n1229,230\r\n1220,226\r\n1210,224\r\n1200,224\r\n1191,224\r\n1181,224\r\n1172,226\r\n1162,230\r\n1153,234\r\n1144,238\r\n1135,244\r\n1126,252\r\n1116,260\r\n1108,268\r\n1099,278\r\n1090,289\r\n1081,300\r\n1072,312\r\n1063,325\r\n1054,338\r\n1045,352\r\n1037,367\r\n1028,383\r\n1019,399\r\n1011,416\r\n1002,434\r\n994,453\r\n985,472\r\n976,492\r\n688,1204\r\n678,1223\r\n668,1242\r\n657,1259\r\n645,1276\r\n632,1291\r\n619,1305\r\n604,1318\r\n589,1330\r\n572,1341\r\n555,1350\r\n537,1359\r\n518,1366\r\n499,1373\r\n478,1378\r\n457,1382\r\n423,1386\r\n402,1389\r\n382,1393\r\n363,1397\r\n346,1401\r\n329,1405\r\n313,1410\r\n299,1415\r\n286,1421\r\n274,1427\r\n263,1433\r\n253,1439\r\n245,1446\r\n237,1453\r\n231,1460\r\n226,1468\r\n222,1476\r\n220,1484\r\n219,1490\r\n220,1497\r\n223,1503\r\n227,1508\r\n233,1514\r\n240,1518\r\n250,1522\r\n261,1526\r\n273,1528\r\n287,1531\r\n303,1533\r\n321,1534\r\n340,1536\r\n361,1536\r\n615,1536\r\n638,1536\r\n660,1536\r\n683,1536\r\n705,1536\r\n728,1536\r\n750,1536\r\n773,1536\r\n795,1536\r\n818,1536\r\n840,1536\r\n863,1536\r\n885,1536\r\n908,1536\r\n930,1536\r\n",
  "Espana": "x,y\r\n1961,1360\r\n2823,1360\r\n2844,1359\r\n2864,1356\r\n2882,1352\r\n2899,1346\r\n2915,1339\r\n2929,1331\r\n2941,1322\r\n2953,1310\r\n2962,1298\r\n2971,1284\r\n2978,1269\r\n2984,1253\r\n2988,1235\r\n2991,1216\r\n2992,1195\r\n2992,1173\r\n2991,1152\r\n2990,1133\r\n2989,1115\r\n2986,1098\r\n2984,1083\r\n2980,1069\r\n2976,1056\r\n2972,1044\r\n2967,1034\r\n2961,1025\r\n2955,1018\r\n2948,1011\r\n2941,1006\r\n2933,1003\r\n2924,1000\r\n2916,1000\r\n2907,997\r\n2899,994\r\n2892,990\r\n2885,985\r\n2879,979\r\n2873,971\r\n2868,963\r\n2864,953\r\n2860,943\r\n2856,931\r\n2854,918\r\n2851,905\r\n2850,890\r\n2849,874\r\n2848,857\r\n2848,839\r\n2847,821\r\n2844,804\r\n2841,788\r\n2836,772\r\n2829,756\r\n2822,741\r\n2813,726\r\n2803,712\r\n2792,698\r\n2779,685\r\n2766,672\r\n2751,660\r\n2735,648\r\n2717,637\r\n2698,626\r\n2630,590\r\n2610,581\r\n2592,573\r\n2575,566\r\n2558,561\r\n2542,557\r\n2527,554\r\n2513,553\r\n2499,553\r\n2486,554\r\n2475,556\r\n2464,560\r\n2453,565\r\n2444,571\r\n2435,578\r\n2428,587\r\n2420,597\r\n2415,607\r\n2411,617\r\n2408,627\r\n2407,637\r\n2407,647\r\n2409,657\r\n2412,667\r\n2416,677\r\n2422,687\r\n2430,697\r\n2438,707\r\n2449,717\r\n2460,727\r\n2473,737\r\n2488,747\r\n2504,757\r\n2519,768\r\n2534,779\r\n2548,791\r\n2562,804\r\n2574,818\r\n2586,832\r\n2598,848\r\n2609,863\r\n2619,880\r\n2629,897\r\n2637,916\r\n2646,934\r\n2653,954\r\n2660,974\r\n2667,995\r\n2677,1037\r\n2682,1056\r\n2684,1074\r\n2685,1089\r\n2685,1102\r\n2683,1114\r\n2679,1122\r\n2674,1129\r\n2668,1134\r\n2660,1137\r\n2650,1137\r\n2639,1135\r\n2626,1131\r\n2612,1125\r\n2596,1117\r\n2579,1107\r\n1821,605\r\n1802,595\r\n1784,586\r\n1767,579\r\n1749,575\r\n1732,572\r\n1715,571\r\n1699,572\r\n1683,575\r\n1668,580\r\n1652,586\r\n1637,595\r\n1623,605\r\n1608,618\r\n1595,632\r\n1581,649\r\n1443,839\r\n1431,857\r\n1419,875\r\n1408,892\r\n1398,909\r\n1389,926\r\n1381,942\r\n1374,958\r\n1367,973\r\n1361,989\r\n1356,1004\r\n1352,1018\r\n1349,1033\r\n1346,1047\r\n1345,1060\r\n1344,1074\r\n1344,1086\r\n1343,1099\r\n1340,1110\r\n1336,1121\r\n1331,1130\r\n1324,1139\r\n1316,1147\r\n1307,1155\r\n1297,1161\r\n1285,1167\r\n1272,1172\r\n1257,1176\r\n1242,1179\r\n1225,1182\r\n1206,1183\r\n1186,1184\r\n1166,1184\r\n1145,1183\r\n1124,1182\r\n1103,1179\r\n1083,1176\r\n1063,1172\r\n1043,1167\r\n1023,1162\r\n1003,1155\r\n983,1148\r\n964,1140\r\n945,1131\r\n925,1122\r\n906,1112\r\n888,1100\r\n869,1088\r\n635,928\r\n619,916\r\n606,904\r\n595,894\r\n587,885\r\n581,876\r\n578,868\r\n577,861\r\n579,854\r\n584,849\r\n591,844\r\n600,840\r\n613,837\r\n627,834\r\n645,833\r\n665,832\r\n903,832\r\n925,831\r\n946,828\r\n966,825\r\n985,820\r\n1003,814\r\n1021,807\r\n1037,799\r\n1053,789\r\n1068,779\r\n1082,767\r\n1095,754\r\n1107,739\r\n1119,724\r\n1130,707\r\n1140,690\r\n1148,670\r\n1156,653\r\n1161,636\r\n1164,620\r\n1165,606\r\n1164,593\r\n1161,580\r\n1156,569\r\n1150,559\r\n1141,551\r\n1130,543\r\n1118,536\r\n1103,531\r\n1086,527\r\n1068,524\r\n1047,522\r\n521,502\r\n499,503\r\n478,504\r\n457,507\r\n438,511\r\n418,517\r\n400,524\r\n382,532\r\n365,541\r\n349,551\r\n333,563\r\n318,576\r\n304,590\r\n290,606\r\n277,623\r\n265,641\r\n247,671\r\n237,690\r\n228,709\r\n220,727\r\n213,745\r\n208,763\r\n204,780\r\n202,797\r\n201,814\r\n201,830\r\n202,846\r\n204,862\r\n208,877\r\n213,892\r\n220,907\r\n228,921\r\n236,935\r\n246,949\r\n256,962\r\n267,975\r\n278,987\r\n290,999\r\n302,1011\r\n315,1022\r\n329,1034\r\n343,1044\r\n357,1054\r\n373,1064\r\n388,1074\r\n405,1083\r\n422,1092\r\n439,1100\r\n457,1108\r\n474,1116\r\n490,1125\r\n505,1134\r\n518,1142\r\n531,1152\r\n543,1161\r\n553,1171\r\n563,1181\r\n571,1191\r\n579,1202\r\n585,1212\r\n590,1224\r\n594,1235\r\n597,1246\r\n600,1258\r\n600,1270\r\n603,1281\r\n607,1292\r\n612,1302\r\n618,1310\r\n626,1319\r\n635,1326\r\n645,1333\r\n657,1339\r\n670,1344\r\n684,1349\r\n700,1352\r\n717,1356\r\n736,1358\r\n756,1359\r\n777,1360\r\n1623,1360\r\n1646,1360\r\n1668,1360\r\n1691,1360\r\n1713,1360\r\n1736,1360\r\n1758,1360\r\n1781,1360\r\n1803,1360\r\n1826,1360\r\n1848,1360\r\n1871,1360\r\n1893,1360\r\n1916,1360\r\n1938,1360\r\n",
  "Estados_Unidos": "x,y\r\n913,1522\r\n1103,1582\r\n1122,1587\r\n1140,1590\r\n1156,1592\r\n1169,1592\r\n1181,1590\r\n1191,1586\r\n1199,1581\r\n1205,1575\r\n1209,1566\r\n1211,1556\r\n1211,1544\r\n1209,1530\r\n1205,1515\r\n1199,1498\r\n1191,1480\r\n1177,1448\r\n1169,1428\r\n1162,1409\r\n1158,1390\r\n1155,1371\r\n1153,1352\r\n1154,1334\r\n1156,1316\r\n1160,1299\r\n1165,1282\r\n1172,1266\r\n1181,1249\r\n1192,1233\r\n1204,1218\r\n1218,1203\r\n1234,1188\r\n1454,1004\r\n1470,990\r\n1485,976\r\n1499,962\r\n1511,949\r\n1522,936\r\n1531,923\r\n1540,911\r\n1547,899\r\n1553,887\r\n1557,875\r\n1561,864\r\n1563,853\r\n1564,842\r\n1563,831\r\n1562,821\r\n1558,811\r\n1557,801\r\n1556,791\r\n1557,782\r\n1558,772\r\n1561,763\r\n1565,754\r\n1571,744\r\n1577,736\r\n1585,727\r\n1594,718\r\n1604,709\r\n1615,701\r\n1628,692\r\n1641,684\r\n1656,676\r\n1672,668\r\n1688,661\r\n1703,654\r\n1718,648\r\n1733,644\r\n1747,639\r\n1761,636\r\n1775,633\r\n1789,631\r\n1802,630\r\n1815,629\r\n1827,630\r\n1840,630\r\n1852,632\r\n1863,635\r\n1874,638\r\n1886,642\r\n1896,645\r\n1908,648\r\n1918,650\r\n1930,650\r\n1940,651\r\n1952,650\r\n1962,649\r\n1974,647\r\n1984,644\r\n1996,641\r\n2006,636\r\n2018,632\r\n2028,626\r\n2040,619\r\n2050,612\r\n2062,604\r\n2073,596\r\n2086,589\r\n2099,582\r\n2113,576\r\n2127,570\r\n2142,564\r\n2158,559\r\n2175,554\r\n2193,549\r\n2211,545\r\n2230,541\r\n2249,538\r\n2269,535\r\n2290,532\r\n2312,530\r\n2360,526\r\n2382,524\r\n2404,521\r\n2426,517\r\n2448,513\r\n2469,508\r\n2491,503\r\n2512,497\r\n2533,491\r\n2554,484\r\n2575,477\r\n2596,469\r\n2616,460\r\n2636,451\r\n2656,442\r\n2676,432\r\n2764,384\r\n2782,374\r\n2800,363\r\n2816,352\r\n2832,342\r\n2846,331\r\n2859,321\r\n2871,311\r\n2882,300\r\n2892,290\r\n2900,280\r\n2908,269\r\n2914,259\r\n2920,249\r\n2924,239\r\n2927,229\r\n2929,219\r\n2930,210\r\n2929,202\r\n2926,195\r\n2922,189\r\n2917,183\r\n2910,179\r\n2901,176\r\n2891,173\r\n2880,172\r\n2867,172\r\n2853,172\r\n2837,173\r\n2819,176\r\n2800,179\r\n2780,184\r\n2644,216\r\n2622,222\r\n2600,227\r\n2578,232\r\n2557,238\r\n2535,243\r\n2513,248\r\n2491,253\r\n2469,259\r\n2447,264\r\n2425,269\r\n2403,275\r\n2382,280\r\n2360,285\r\n2338,290\r\n2316,296\r\n1060,600\r\n1041,606\r\n1023,613\r\n1009,620\r\n996,628\r\n986,636\r\n979,645\r\n974,655\r\n971,666\r\n971,677\r\n973,688\r\n977,701\r\n984,714\r\n993,727\r\n1004,742\r\n1018,756\r\n1110,844\r\n1124,858\r\n1137,872\r\n1148,885\r\n1157,897\r\n1164,908\r\n1169,918\r\n1173,927\r\n1174,935\r\n1174,942\r\n1172,949\r\n1168,954\r\n1163,959\r\n1155,963\r\n1146,966\r\n1134,968\r\n1122,968\r\n1108,969\r\n1096,968\r\n1082,967\r\n1070,965\r\n1056,962\r\n1044,959\r\n1030,954\r\n1018,950\r\n1004,944\r\n992,937\r\n978,930\r\n966,922\r\n952,913\r\n940,904\r\n926,894\r\n914,882\r\n902,873\r\n892,866\r\n883,861\r\n875,858\r\n869,857\r\n865,858\r\n862,861\r\n860,865\r\n859,872\r\n860,881\r\n863,891\r\n866,904\r\n871,919\r\n878,935\r\n886,954\r\n906,998\r\n914,1018\r\n921,1037\r\n926,1054\r\n929,1071\r\n932,1087\r\n933,1102\r\n932,1116\r\n930,1130\r\n927,1142\r\n923,1153\r\n917,1164\r\n909,1174\r\n900,1182\r\n890,1190\r\n878,1197\r\n866,1203\r\n852,1208\r\n839,1211\r\n825,1213\r\n812,1213\r\n798,1212\r\n784,1210\r\n769,1207\r\n755,1202\r\n740,1195\r\n725,1188\r\n710,1179\r\n695,1168\r\n680,1156\r\n664,1143\r\n649,1129\r\n631,1111\r\n615,1097\r\n599,1085\r\n583,1074\r\n566,1065\r\n549,1058\r\n532,1053\r\n515,1050\r\n498,1048\r\n480,1048\r\n463,1050\r\n445,1053\r\n427,1059\r\n409,1066\r\n390,1075\r\n372,1086\r\n316,1122\r\n300,1135\r\n286,1147\r\n275,1159\r\n266,1170\r\n260,1182\r\n256,1193\r\n254,1204\r\n255,1215\r\n258,1225\r\n264,1236\r\n273,1246\r\n283,1256\r\n296,1266\r\n312,1275\r\n330,1285\r\n598,1403\r\n618,1412\r\n639,1421\r\n660,1430\r\n681,1438\r\n701,1447\r\n722,1455\r\n743,1463\r\n764,1471\r\n785,1479\r\n807,1487\r\n828,1494\r\n849,1501\r\n870,1508\r\n892,1515\r\n",
  "Canada": "x,y\r\n2124,817\r\n2420,943\r\n2441,952\r\n2461,961\r\n2481,971\r\n2500,981\r\n2519,992\r\n2537,1003\r\n2556,1015\r\n2573,1026\r\n2591,1039\r\n2608,1051\r\n2625,1064\r\n2641,1078\r\n2657,1092\r\n2673,1106\r\n2688,1120\r\n2704,1136\r\n2718,1149\r\n2733,1162\r\n2748,1174\r\n2763,1185\r\n2778,1195\r\n2792,1203\r\n2807,1211\r\n2821,1217\r\n2836,1223\r\n2850,1227\r\n2864,1230\r\n2879,1233\r\n2893,1234\r\n2907,1234\r\n2921,1233\r\n2935,1231\r\n2947,1230\r\n2958,1230\r\n2967,1231\r\n2974,1233\r\n2980,1236\r\n2984,1240\r\n2986,1245\r\n2986,1251\r\n2985,1258\r\n2982,1266\r\n2978,1275\r\n2971,1285\r\n2963,1296\r\n2954,1308\r\n2942,1321\r\n2930,1335\r\n2916,1348\r\n2902,1361\r\n2887,1372\r\n2872,1384\r\n2856,1394\r\n2840,1403\r\n2823,1412\r\n2805,1420\r\n2787,1427\r\n2769,1434\r\n2749,1440\r\n2730,1444\r\n2709,1449\r\n2688,1452\r\n2667,1455\r\n2645,1457\r\n2624,1458\r\n2604,1460\r\n2585,1460\r\n2566,1460\r\n2549,1460\r\n2533,1458\r\n2517,1457\r\n2503,1455\r\n2489,1452\r\n2477,1450\r\n2465,1446\r\n2454,1442\r\n2444,1438\r\n2435,1432\r\n2428,1427\r\n2420,1421\r\n2413,1416\r\n2405,1411\r\n2396,1407\r\n2386,1403\r\n2376,1400\r\n2365,1398\r\n2354,1396\r\n2342,1396\r\n2329,1395\r\n2316,1395\r\n2302,1396\r\n2288,1398\r\n2273,1400\r\n2257,1403\r\n2240,1406\r\n2224,1410\r\n2206,1413\r\n2190,1415\r\n2172,1416\r\n2156,1417\r\n2138,1416\r\n2122,1414\r\n2104,1412\r\n2088,1408\r\n2070,1404\r\n2054,1398\r\n2036,1392\r\n2020,1385\r\n2002,1377\r\n1986,1368\r\n1968,1358\r\n1952,1346\r\n1935,1337\r\n1919,1328\r\n1904,1321\r\n1889,1314\r\n1875,1309\r\n1861,1305\r\n1848,1303\r\n1836,1301\r\n1824,1301\r\n1812,1302\r\n1802,1304\r\n1791,1307\r\n1782,1312\r\n1773,1317\r\n1764,1324\r\n1756,1332\r\n1747,1339\r\n1738,1344\r\n1728,1349\r\n1717,1352\r\n1705,1354\r\n1693,1355\r\n1680,1354\r\n1666,1352\r\n1652,1349\r\n1637,1345\r\n1621,1340\r\n1604,1334\r\n1587,1326\r\n1569,1317\r\n1550,1307\r\n1378,1205\r\n1358,1194\r\n1339,1182\r\n1321,1169\r\n1302,1157\r\n1284,1144\r\n1266,1131\r\n1249,1117\r\n1231,1103\r\n1214,1089\r\n1197,1075\r\n1180,1060\r\n1164,1045\r\n1148,1029\r\n1132,1014\r\n1116,998\r\n1044,922\r\n1030,907\r\n1017,891\r\n1004,877\r\n993,862\r\n983,849\r\n974,835\r\n966,823\r\n960,811\r\n954,799\r\n949,788\r\n946,777\r\n944,767\r\n942,758\r\n942,749\r\n943,740\r\n945,732\r\n946,724\r\n945,715\r\n943,706\r\n940,697\r\n936,687\r\n930,678\r\n923,667\r\n915,657\r\n906,646\r\n895,635\r\n883,624\r\n869,612\r\n855,600\r\n839,588\r\n822,575\r\n778,545\r\n760,532\r\n741,520\r\n722,509\r\n702,498\r\n683,488\r\n663,478\r\n643,468\r\n623,460\r\n602,451\r\n582,443\r\n561,436\r\n540,429\r\n519,423\r\n497,417\r\n475,411\r\n373,389\r\n352,383\r\n333,378\r\n315,372\r\n299,365\r\n284,358\r\n271,351\r\n259,344\r\n249,336\r\n240,327\r\n232,319\r\n226,310\r\n221,300\r\n218,290\r\n216,280\r\n216,270\r\n216,258\r\n219,248\r\n223,239\r\n228,230\r\n234,223\r\n242,216\r\n251,210\r\n261,205\r\n273,200\r\n286,197\r\n300,194\r\n316,192\r\n333,191\r\n351,191\r\n371,191\r\n392,193\r\n536,207\r\n558,210\r\n581,212\r\n603,216\r\n625,219\r\n647,222\r\n669,226\r\n691,230\r\n713,235\r\n735,240\r\n757,245\r\n779,250\r\n801,255\r\n822,261\r\n844,267\r\n865,273\r\n1119,351\r\n1140,357\r\n1162,364\r\n1183,371\r\n1204,378\r\n1226,385\r\n1247,393\r\n1268,400\r\n1289,407\r\n1310,415\r\n1332,423\r\n1353,431\r\n1374,439\r\n1395,447\r\n1416,455\r\n1436,463\r\n1796,609\r\n1815,617\r\n1834,625\r\n1851,633\r\n1867,640\r\n1881,648\r\n1895,655\r\n1907,662\r\n1918,668\r\n1927,675\r\n1936,681\r\n1943,687\r\n1949,693\r\n1954,699\r\n1957,704\r\n1960,710\r\n1960,714\r\n1963,720\r\n1966,725\r\n1971,731\r\n1977,737\r\n1984,743\r\n1992,749\r\n2002,756\r\n2013,763\r\n2025,770\r\n2038,777\r\n2053,785\r\n2069,793\r\n2086,801\r\n2104,809\r\n",
  "Italia": "x,y\r\n2025,1536\r\n2615,1536\r\n2637,1535\r\n2659,1534\r\n2680,1531\r\n2701,1528\r\n2722,1524\r\n2742,1519\r\n2761,1513\r\n2781,1507\r\n2799,1499\r\n2818,1491\r\n2836,1482\r\n2854,1473\r\n2871,1462\r\n2888,1451\r\n2904,1438\r\n2920,1426\r\n2935,1413\r\n2948,1400\r\n2960,1388\r\n2971,1376\r\n2980,1364\r\n2988,1353\r\n2995,1342\r\n3001,1330\r\n3005,1320\r\n3008,1309\r\n3009,1299\r\n3010,1289\r\n3009,1279\r\n3006,1270\r\n3002,1260\r\n2998,1252\r\n2991,1243\r\n2984,1235\r\n2976,1228\r\n2967,1221\r\n2956,1215\r\n2945,1209\r\n2932,1204\r\n2918,1200\r\n2903,1196\r\n2887,1192\r\n2870,1190\r\n2852,1187\r\n2833,1186\r\n2813,1185\r\n2791,1184\r\n1945,1184\r\n1923,1184\r\n1902,1183\r\n1882,1182\r\n1862,1181\r\n1843,1179\r\n1825,1177\r\n1807,1175\r\n1791,1173\r\n1775,1170\r\n1759,1167\r\n1745,1163\r\n1731,1160\r\n1718,1156\r\n1705,1151\r\n1694,1146\r\n1682,1142\r\n1672,1137\r\n1661,1133\r\n1651,1129\r\n1642,1125\r\n1632,1122\r\n1623,1119\r\n1614,1117\r\n1606,1115\r\n1598,1113\r\n1590,1112\r\n1582,1111\r\n1575,1111\r\n1568,1111\r\n1561,1111\r\n1555,1112\r\n1549,1112\r\n1542,1113\r\n1535,1112\r\n1526,1110\r\n1518,1107\r\n1508,1104\r\n1497,1099\r\n1486,1094\r\n1474,1088\r\n1461,1081\r\n1448,1073\r\n1434,1064\r\n1418,1054\r\n1403,1043\r\n1386,1031\r\n1369,1019\r\n999,741\r\n981,727\r\n964,713\r\n947,699\r\n931,684\r\n915,668\r\n899,653\r\n884,637\r\n869,620\r\n855,604\r\n841,587\r\n827,569\r\n814,551\r\n801,533\r\n788,515\r\n776,496\r\n680,336\r\n667,318\r\n654,302\r\n641,287\r\n626,273\r\n611,261\r\n596,249\r\n579,240\r\n562,231\r\n544,224\r\n526,219\r\n507,215\r\n487,212\r\n467,210\r\n446,210\r\n424,211\r\n344,221\r\n323,224\r\n305,229\r\n288,235\r\n274,242\r\n261,251\r\n250,260\r\n241,271\r\n234,282\r\n229,295\r\n226,309\r\n225,324\r\n226,340\r\n229,358\r\n234,376\r\n240,396\r\n336,628\r\n344,648\r\n352,666\r\n360,683\r\n368,699\r\n375,714\r\n382,728\r\n389,741\r\n396,752\r\n403,762\r\n409,771\r\n415,779\r\n421,786\r\n427,791\r\n432,796\r\n438,799\r\n442,801\r\n447,804\r\n452,809\r\n457,815\r\n462,822\r\n466,830\r\n471,840\r\n475,850\r\n479,862\r\n484,876\r\n488,890\r\n492,906\r\n496,924\r\n500,942\r\n503,962\r\n507,983\r\n549,1241\r\n553,1263\r\n557,1283\r\n562,1303\r\n567,1322\r\n572,1340\r\n578,1357\r\n584,1374\r\n590,1389\r\n597,1404\r\n604,1418\r\n611,1431\r\n619,1444\r\n627,1455\r\n635,1466\r\n644,1476\r\n652,1484\r\n662,1493\r\n673,1501\r\n685,1508\r\n697,1515\r\n710,1521\r\n724,1527\r\n739,1532\r\n755,1536\r\n771,1540\r\n789,1544\r\n807,1546\r\n826,1549\r\n846,1550\r\n867,1551\r\n889,1552\r\n919,1552\r\n941,1552\r\n961,1551\r\n981,1550\r\n1000,1548\r\n1017,1546\r\n1034,1544\r\n1050,1542\r\n1064,1538\r\n1078,1535\r\n1091,1531\r\n1103,1527\r\n1114,1523\r\n1124,1518\r\n1133,1513\r\n1140,1507\r\n1148,1501\r\n1154,1496\r\n1161,1491\r\n1168,1487\r\n1174,1484\r\n1181,1481\r\n1187,1479\r\n1193,1478\r\n1199,1478\r\n1205,1478\r\n1211,1479\r\n1216,1480\r\n1222,1483\r\n1227,1486\r\n1232,1489\r\n1238,1494\r\n1242,1498\r\n1249,1503\r\n1256,1508\r\n1264,1512\r\n1273,1515\r\n1284,1519\r\n1295,1522\r\n1308,1525\r\n1322,1527\r\n1337,1529\r\n1353,1531\r\n1370,1533\r\n1388,1534\r\n1407,1535\r\n1427,1536\r\n1449,1536\r\n1687,1536\r\n1710,1536\r\n1732,1536\r\n1755,1536\r\n1777,1536\r\n1800,1536\r\n1822,1536\r\n1845,1536\r\n1867,1536\r\n1890,1536\r\n1912,1536\r\n1935,1536\r\n1957,1536\r\n1980,1536\r\n2002,1536\r\n"
}
const routes=new Map(maps.map(name=>{
 const file='mapas/'+name+'/ruta.csv'
 try{return [file,fs.readFileSync(file,'utf8')]}
 catch(err){
  if(err.code!=='ENOENT'||!bundledRoutes[name])throw err
  console.log('Ruta integrada: '+name)
  return [file,bundledRoutes[name]]
 }
}))
const tracks=Array.from(routes.values(),csv=>track(csv))
const routeTags=new Map(Array.from(routes,([path,csv])=>[path,'"'+crypto.createHash('sha256').update(csv).digest('hex')+'"']))
const rooms=new Map(),port=Number(process.env.PORT||4878),reconnectGrace=120000,selectionTime=40000,finishTime=50000,maxSpectators=20,maxParticipants=27
const racers=r=>r.players.filter(p=>!p.spectator)
const settled=c=>c.done||c.out||c.timedOut
const finishLeft=r=>r.finishDeadline==null||r.cars.every(settled)&&!r.cars.some(c=>c.timedOut)?null:Math.max(0,r.finishDeadline-Date.now())
function expireSelections(r){
 if(r.solo||r.cars)return
 const now=Date.now()
 for(const p of r.players)if(!p.spectator&&p.id===null&&now>=p.selectUntil)p.spectator=true
}
function canWatch(r,p){
 return !!r.cars&&(p.spectator||r.cars.some(c=>c.id===p.id&&c.out))
}
function prepareStart(r){
 r.startDuration=5+crypto.randomInt(700,2201)/1000
 r.time=-r.startDuration
}
function restartIfReady(r){
 const drivers=racers(r)
 if(!drivers.length||!r.cars||!drivers.every(p=>p.ready))return
 const lineup=r.lineup.filter(c=>r.bots||drivers.some(p=>p.id===c.id))
 r.cars=grid(lineup.map(c=>c.id))
 r.cars.forEach((c,i)=>{
  c.driver=lineup[i].driver
  c.tyre=c.next=lineup[i].tyre
 })
 for(const p of r.players){p.ready=false;p.keys={}}
 r.round++
 prepareStart(r)
 r.finishDeadline=null
 r.weather=makeWeather(r.tutorial)
}
function leave(r,p){
 p.socket?.terminate()
 if(!r.bots&&r.cars)r.cars=r.cars.filter(c=>c.id!==p.id||settled(c))
 r.players.splice(r.players.indexOf(p),1)
 if(!r.players.length)rooms.delete(r.code)
 else restartIfReady(r)
}
function applyKeys(p,keys,r){
 if(r.cars&&(keys.w||keys.shift)&&!p.keys.w&&!p.keys.shift){
  const car=r.cars.find(c=>c.id===p.id)
  if(car)launchAttempt(car,r.time,p.socket?p.ping??0:0)
 }
  p.keys={pit:Number.isInteger(keys.pit)?keys.pit:0,next:[0,1,2,3,4].includes(keys.next)?keys.next:1,space:!!keys.space,shift:!!keys.shift,w:!!keys.w,a:!!keys.a,s:!!keys.s,d:!!keys.d,g:Number.isInteger(keys.g)&&keys.g>=1&&keys.g<=4?keys.g:0}
 p.inputAt=Date.now()
}
function measure(p,ms){
 if(Number.isFinite(ms)&&ms>=0&&ms<30000){
  p.ping=Math.max(1,Math.round(p.ping==null?ms:p.ping*.65+ms*.35))
 }
}
function latency(players){
 const now=Date.now()
 return players.map(p=>now-p.last>3000?-1:p.ping??null)
}
function request({op,code,key,id,keys,driver=0,round,ping,watching}){
 let r=rooms.get(code),p=r?.players.find(x=>x.key===key)
 if(p&&Date.now()-p.last>reconnectGrace){
  leave(r,p);p=null
  if(!rooms.has(code))r=null
 }
 if(r)expireSelections(r)
 if(op==='tutorial'||op==='solo'||op==='create'){
  do{code=crypto.randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(code))
  r={code,round:1,bots:true,laps:op==='tutorial'?2:40,weather:makeWeather(op==='tutorial'),solo:op!=='create',tutorial:op==='tutorial',map:crypto.randomInt(6),players:[],time:0}
  rooms.set(code,r)
 }else if(op==='join'){
  if(!r||r.solo)throw Error('Sala no encontrada')
  if(r.cars&&r.players.filter(x=>x.spectator).length>=maxSpectators)throw Error('Sala llena de espectadores')
  if(!r.cars&&(racers(r).length>=7||r.players.length>=maxParticipants))throw Error('Sala llena')
 }else if(!p)throw Error('Sesión cerrada')
 if(['tutorial','solo','create','join'].includes(op)){
  p={key:crypto.randomUUID(),id:null,keys:{},spectator:op==='join'&&!!r.cars,selectUntil:Date.now()+selectionTime}
  r.players.push(p)
 }
 if(p.spectator&&!['join','sync','leave'].includes(op))throw Error('Solo puedes observar esta carrera')
 if(op==='bots'){
  if(r.solo||r.cars||p!==racers(r)[0]||typeof id!=='boolean')throw Error('Solo el anfitrión puede cambiar los rivales')
  r.bots=id
 }
 if(op==='laps'){
  if(r.tutorial||r.cars||p!==racers(r)[0]||![3,5,10,20,40].includes(id))throw Error('Duración no disponible')
  r.laps=id
 }
 p.last=Date.now()
 p.watching=watching===true&&canWatch(r,p)
 if(!p.socket)measure(p,ping)
 if(op==='leave'){leave(r,p);return {}}
 if(op==='pick'&&!r.cars){
  if(!Number.isInteger(id)||id<0||id>6||r.players.some(x=>x!==p&&x.id===id))throw Error('Piloto ocupado')
  if(!Number.isInteger(driver)||!drivers[id][driver])throw Error('Piloto no válido')
  if(r.players.some(x=>x!==p&&x.id!==null&&drivers[x.id][x.driver].name===drivers[id][driver].name))throw Error('Piloto ocupado')
  p.driver=driver
  p.id=id;p.tyre=[0,1,2,3,4].includes(keys?.next)?keys.next:1
 }
 if(op==='change'&&!r.cars){p.id=null;p.selectUntil=Date.now()+selectionTime}
 if(op==='start'&&(r.cars||p!==racers(r)[0]))throw Error('Solo el anfitrión puede iniciar la carrera')
 if((op==='start'||r.solo&&p.id!==null)&&!r.cars&&p===racers(r)[0]){
  const active=racers(r),ids=active.map(x=>x.id)
  if(ids.includes(null))throw Error('Faltan pilotos por elegir')
  prepareStart(r)
  r.cars=grid(r.tutorial||!r.bots?ids:[...ids,...[0,1,2,3,4,5,6].filter(i=>!ids.includes(i))])
  const used=new Set(active.map(x=>drivers[x.id][x.driver].name))
  for(const c of r.cars){
   const owner=active.find(x=>x.id===c.id)
   c.tyre=c.next=owner?.tyre??(c.id%3)
   const team=drivers[c.id]
   const available=team.filter(d=>!used.has(d.name))
   c.driver=owner?.driver??team.indexOf(available[crypto.randomInt(available.length)])
   used.add(team[c.driver].name)
  }
 }
 if(r.cars&&!r.lineup)r.lineup=r.cars.map(({id,driver,tyre})=>({id,driver,tyre}))
 if(op==='rematch'&&round===r.round){
  const me=r.cars?.find(c=>c.id===p.id)
  if(!me||!settled(me))throw Error('Termina la carrera antes de pedir revancha')
  p.ready=!p.ready
  restartIfReady(r)
 }
 if(keys&&!p.spectator&&(!round||round===r.round)){
  if(!p.socket)applyKeys(p,keys,r)
 }
 const {water,rain,left,next}=r.weather
 const active=racers(r)
 return {startDuration:r.startDuration,pings:latency(active),round:r.round,ready:active.filter(x=>x.ready).map(x=>x.id),bots:r.bots,laps:r.laps,finishLeft:finishLeft(r),weather:{water,rain,left,next},code:r.code,key:p.key,tutorial:r.tutorial,solo:r.solo,map:r.map,me:p.id,spectator:p.spectator,roomFull:r.players.length>=maxParticipants,selectionLeft:!r.solo&&!p.spectator&&p.id===null?Math.max(0,p.selectUntil-Date.now()):null,host:active[0]===p,players:active.map(x=>x.id),pilots:active.map(x=>x.id===null?null:drivers[x.id][x.driver].name),roster:active.map(x=>({id:x.id,driver:x.id===null?null:x.driver})),cars:r.cars,time:r.time}
}
// Simulate fixed steps independently of network round trips and timer jitter.
const quantum=1/60
let last=performance.now(),debt=0,snapshotDebt=0
setInterval(()=>{
 const now=performance.now()
 debt=Math.min(.25,debt+(now-last)/1000)
 last=now
 const steps=Math.floor(debt/quantum)
 if(!steps)return
 debt-=steps*quantum
 for(const r of rooms.values()){
  for(const p of [...r.players])if(Date.now()-p.last>reconnectGrace)leave(r,p)
  expireSelections(r)
  if(!r.cars||r.cars.every(settled))continue
  if(r.finishDeadline!=null&&Date.now()>=r.finishDeadline){
   for(const c of r.cars)if(!settled(c)){c.timedOut=true;c.v=0}
   continue
  }
  // Fast-forward only the AI once all human drivers have finished or retired.
  const humansActive=r.cars.some(c=>!settled(c)&&r.players.some(p=>p.id===c.id))
  const realtime=humansActive||r.finishDeadline!=null||r.players.some(p=>p.watching&&Date.now()-p.last<3000)
  const ticks=realtime?steps:20
  const inputs=new Map(racers(r).map(p=>[p.id,Date.now()-p.inputAt<850?p.keys:{}]))
  for(let n=0;n<ticks;n++){
   const elapsed=realtime?quantum:1/30
   r.time+=elapsed
   if(r.time<=0)continue

   advanceWeather(r.weather,elapsed)
   step(r.cars,tracks[r.map],r.time,elapsed,inputs,r.laps,r.weather.water)
   if(r.finishDeadline==null&&r.cars.filter(c=>c.done).length>=3)r.finishDeadline=Date.now()+finishTime
   if(!realtime&&(r.finishDeadline!=null||r.cars.every(settled)))break
  }
 }
 // Publish once per three physics ticks. Avoid independent timer drift.
 snapshotDebt+=steps
 if(snapshotDebt>=3){snapshotDebt%=3;broadcastRooms()}
},1000/60)
function notModified(req,res,etag){
 res.setHeader('Cache-Control','public, max-age=0, must-revalidate')
 res.setHeader('ETag',etag)
 if((req.method==='GET'||req.method==='HEAD')&&req.headers['if-none-match']?.split(',').some(tag=>tag.trim()===etag||tag.trim()==='*')){
  res.writeHead(304);res.end()
  return true
 }
 return false
}
const server=http.createServer(async(req,res)=>{
 if(req.url==='/api'&&req.method==='POST'&&req.headers['content-type']==='application/json'){
  res.setHeader('Content-Type','application/json')
  try{
   let body=''
   for await(const chunk of req){body+=chunk;if(body.length>2048)throw Error('Solicitud inválida')}
   const data=request(JSON.parse(body))
   // Only loopback clients need a LAN address instead of localhost in invitations.
   if(req.socket.remoteAddress==='127.0.0.1'&&!data.solo&&!data.cars){
    const addresses=Object.values(os.networkInterfaces()).flat().filter(a=>a.family==='IPv4'&&!a.internal)
    data.lan=addresses.find(a=>a.address.startsWith('192.168.'))?.address||addresses.find(a=>a.address.startsWith('10.'))?.address
   }
   res.end(JSON.stringify(data))
  }catch(e){res.end(JSON.stringify({error:e.message}))}
  return
 }
 const path=req.url==='/'?'index.html':req.url.slice(1)
 if(routes.has(path)){
  res.setHeader('Content-Type','text/csv; charset=utf-8')
  if(notModified(req,res,routeTags.get(path)))return
  return res.end(routes.get(path))
 }
 if(!/^(index\.html|musica-de-carrera\.ogg|logo\.(?:png|webp)|style\.css|motor\.js|circuito\.js|game\.js|(?:mapas|perosnajes)\/[\w/-]+\.(?:png|webp|csv))$/.test(path)){res.writeHead(404);return res.end()}
 let stat
 try{stat=await fs.promises.stat(path)}
 catch(err){
  if(err.code==='ENOENT'||err.code==='ENOTDIR'){res.writeHead(404);return res.end()}
  console.error('Error al consultar '+path,err);res.writeHead(500);return res.end()
 }
 if(!stat.isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',webp:'image/webp',csv:'text/csv',ogg:'audio/ogg'})[path.split('.').pop()])
 if(notModified(req,res,`W/"${stat.size.toString(16)}-${Math.trunc(stat.mtimeMs).toString(16)}"`))return
 const stream=fs.createReadStream(path)
 stream.on('error',err=>{
  console.error('Error al enviar '+path,err)
  if(res.headersSent)res.destroy(err)
  else{res.writeHead(500);res.end()}
 })
 stream.pipe(res)
}).listen(port,'0.0.0.0',()=>{
 const activePort=server.address().port
 console.log('Formula Omega http://localhost:'+activePort)
 for(let list of Object.values(os.networkInterfaces()))for(let ip of list)if(ip.family==='IPv4'&&!ip.internal)console.log('Red local http://'+ip.address+':'+activePort)
})



// A single snapshot per room, with controls on an independent channel.
const {WebSocketServer}=require('ws')
const live=new WebSocketServer({server,path:'/live',maxPayload:2048,perMessageDeflate:false})
live.on('connection',ws=>{
 let player,room,round,probe
 const timeout=setTimeout(()=>ws.terminate(),4000)
 ws.on('error',()=>ws.terminate())
 ws.on('close',()=>{
  clearTimeout(timeout)
  if(player?.socket===ws)player.socket=null
 })
 ws.on('pong',bytes=>{
  if(player?.socket===ws&&probe&&bytes.toString()===String(probe)){
   measure(player,performance.now()-probe)
   probe=0
  }
 })
 ws.on('message',raw=>{
  try{
   const data=JSON.parse(raw.toString())
   if(!player){
    room=rooms.get(data.code)
    player=room?.players.find(p=>p.key===data.key)
    if(player&&Date.now()-player.last>reconnectGrace){leave(room,player);player=null}
    if(!player||!room.cars||data.round!==room.round)return ws.close(1008)
    clearTimeout(timeout)
    round=room.round
    player.socket?.terminate()
    player.socket=ws
    player.ping=null
    ws.probe=()=>{
     if(probe&&performance.now()-probe>5000)return ws.terminate()
     if(!probe){probe=performance.now();ws.ping(String(probe))}
    }
    ws.probe()
   }
   if(player.socket!==ws||round!==room.round)return ws.close()
   player.last=Date.now()
   player.watching=data.watching===true&&canWatch(room,player)
   if(data.keys&&!player.spectator)applyKeys(player,data.keys,room)
  }catch{ws.close(1008)}
 })
})
setInterval(()=>{
 for(const ws of live.clients)if(ws.readyState===1)ws.probe?.()
},1500)
function broadcastRooms(){
 for(const r of rooms.values()){
  if(!r.cars)continue
  const targets=r.players.filter(p=>p.socket?.readyState===1&&p.socket.bufferedAmount<8192)
  if(!targets.length)continue
  const {water,rain,left,next}=r.weather
  const active=racers(r)
  const snapshot=JSON.stringify({round:r.round,time:r.time,finishLeft:finishLeft(r),weather:{water,rain,left,next},
   players:active.map(p=>p.id),pings:latency(active),cars:r.cars},(k,v)=>
    typeof v==='number'&&k!=='done'?Math.round(v*1000)/1000:v)
  for(const p of targets)p.socket.send(snapshot)
 }
}
