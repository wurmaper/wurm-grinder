(function e(t,n,r){function s(o,u){if(!n[o]){if(!t[o]){var a=typeof require=="function"&&require;if(!u&&a)return a(o,!0);if(i)return i(o,!0);var f=new Error("Cannot find module '"+o+"'");throw f.code="MODULE_NOT_FOUND",f}var l=n[o]={exports:{}};t[o][0].call(l.exports,function(e){var n=t[o][1][e];return s(n?n:e)},l,l.exports,e,t,n,r)}return n[o].exports}var i=typeof require=="function"&&require;for(var o=0;o<r.length;o++)s(r[o]);return s})({1:[function(require,module,exports){
(function(exports) {

  // Complementary error function
  // From Numerical Recipes in C 2e p221
  var erfc = function(x) {
    var z = Math.abs(x);
    var t = 1 / (1 + z / 2);
    var r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 +
            t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 +
            t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 +
            t * (-0.82215223 + t * 0.17087277)))))))))
    return x >= 0 ? r : 2 - r;
  };

  // Inverse complementary error function
  // From Numerical Recipes 3e p265
  var ierfc = function(x) {
    if (x >= 2) { return -100; }
    if (x <= 0) { return 100; }

    var xx = (x < 1) ? x : 2 - x;
    var t = Math.sqrt(-2 * Math.log(xx / 2));

    var r = -0.70711 * ((2.30753 + t * 0.27061) /
            (1 + t * (0.99229 + t * 0.04481)) - t);

    for (var j = 0; j < 2; j++) {
      var err = erfc(r) - xx;
      r += err / (1.12837916709551257 * Math.exp(-(r * r)) - r * err);
    }

    return (x < 1) ? r : -r;
  };

  // Models the normal distribution
  var Gaussian = function(mean, variance) {
    if (variance <= 0) {
      throw new Error('Variance must be > 0 (but was ' + variance + ')');
    }
    this.mean = mean;
    this.variance = variance;
    this.standardDeviation = Math.sqrt(variance);
  }

  // Probability density function
  Gaussian.prototype.pdf = function(x) {
    var m = this.standardDeviation * Math.sqrt(2 * Math.PI);
    var e = Math.exp(-Math.pow(x - this.mean, 2) / (2 * this.variance));
    return e / m;
  };

  // Cumulative density function
  Gaussian.prototype.cdf = function(x) {
    return 0.5 * erfc(-(x - this.mean) / (this.standardDeviation * Math.sqrt(2)));
  };

  // Percent point function
  Gaussian.prototype.ppf = function(x) {
    return this.mean - this.standardDeviation * Math.sqrt(2) * ierfc(2 * x);
  };

  // Product distribution of this and d (scale for constant)
  Gaussian.prototype.mul = function(d) {
    if (typeof(d) === "number") {
      return this.scale(d);
    }
    var precision = 1 / this.variance;
    var dprecision = 1 / d.variance;
    return fromPrecisionMean(
        precision + dprecision, 
        precision * this.mean + dprecision * d.mean);
  };

  // Quotient distribution of this and d (scale for constant)
  Gaussian.prototype.div = function(d) {
    if (typeof(d) === "number") {
      return this.scale(1 / d);
    }
    var precision = 1 / this.variance;
    var dprecision = 1 / d.variance;
    return fromPrecisionMean(
        precision - dprecision, 
        precision * this.mean - dprecision * d.mean);
  };

  // Addition of this and d
  Gaussian.prototype.add = function(d) {
    return gaussian(this.mean + d.mean, this.variance + d.variance);
  };

  // Subtraction of this and d
  Gaussian.prototype.sub = function(d) {
    return gaussian(this.mean - d.mean, this.variance + d.variance);
  };

  // Scale this by constant c
  Gaussian.prototype.scale = function(c) {
    return gaussian(this.mean * c, this.variance * c * c);
  };

  var gaussian = function(mean, variance) {
    return new Gaussian(mean, variance);
  };

  var fromPrecisionMean = function(precision, precisionmean) {
    return gaussian(precisionmean / precision, 1 / precision);
  };

  exports(gaussian);
})
(typeof(exports) !== "undefined"
    ? function(e) { module.exports = e; }
    : function(e) { this["gaussian"] = e; });

},{}],2:[function(require,module,exports){
'use strict';

var _gaussian = require('gaussian');

var _gaussian2 = _interopRequireDefault(_gaussian);

function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }

function normal(mean, std) {
    var _distribution = (0, _gaussian2.default)(mean, std);
    return _distribution.ppf(Math.random());
}

var _stdNorm = (0, _gaussian2.default)(0, 1);
function standardNormal() {
    return _stdNorm.ppf(Math.random());
}

function effectiveSkill(skill, bonus) {
    if (bonus > 70) {
        bonus = 70;
    }
    var linearMax = (100 + skill) / 2;
    var diffToMaxChange = Math.min(skill, linearMax - skill);
    var newBon = diffToMaxChange * bonus / 100;
    skill += newBon;
    return skill;
}

function effectiveWithItem(skill, ql, bonus, signedBonus) {
    if (bonus > 70) {
        bonus = 70;
    }
    var bonusSkill, linearMax;

    if (ql < skill) {
        bonusSkill = (skill + ql) / 2;
    } else {
        linearMax = ql - skill;
        bonusSkill = skill + skill * linearMax / 100;
    }

    if (bonus > 0 || signedBonus) {
        linearMax = (100 + bonusSkill) / 2;
        var diffToMaxChange = Math.min(bonusSkill, linearMax - bonusSkill);
        var newBon = diffToMaxChange * bonus / 100;
        bonusSkill += newBon;
    }
    return bonusSkill;
}
var mobsTaming = { 'Sheep': { 'sstr': 10.0, 'cr': 1.0, 'sum': 11.0 }, 'EpiphanyVynora': { 'sstr': 80.0, 'cr': 96.0, 'sum': 176.0 }, 'Horse': { 'sstr': 22.0, 'cr': 6.0, 'sum': 28.0 }, 'DragonGreen': { 'sstr': 60.0, 'cr': 100.0, 'sum': 160.0 }, 'DrakeSpirit': { 'sstr': 80.0, 'cr': 27.0, 'sum': 107.0 }, 'DeathCrawlerMinion': { 'sstr': 30.0, 'cr': 14.0, 'sum': 44.0 }, 'HellHound': { 'sstr': 60.0, 'cr': 14.0, 'sum': 74.0 }, 'SantaClaus': { 'sstr': 99.0, 'cr': 99.0, 'sum': 198.0 }, 'DrakeBlack': { 'sstr': 55.0, 'cr': 98.0, 'sum': 153.0 }, 'LionMountain': { 'sstr': 25.0, 'cr': 3.0, 'sum': 28.0 }, 'Guide': { 'sstr': 99.0, 'cr': 99.0, 'sum': 198.0 }, 'RatLarge': { 'sstr': 15.0, 'cr': 2.0, 'sum': 17.0 }, 'DrakeBlue': { 'sstr': 60.0, 'cr': 95.0, 'sum': 155.0 }, 'Tortoise': { 'sstr': 30.0, 'cr': 12.0, 'sum': 42.0 }, 'CaveBug': { 'sstr': 40.0, 'cr': 5.0, 'sum': 45.0 }, 'Bison': { 'sstr': 10.0, 'cr': 4.0, 'sum': 14.0 }, 'AvengerOfLight': { 'sstr': 80.0, 'cr': 76.0, 'sum': 156.0 }, 'ManifestationFo': { 'sstr': 50.0, 'cr': 86.0, 'sum': 136.0 }, 'GuardDecent': { 'sstr': 15.0, 'cr': 99.0, 'sum': 114.0 }, 'DemonSol': { 'sstr': 50.0, 'cr': 14.0, 'sum': 64.0 }, 'Pheasant': { 'sstr': 10.0, 'cr': 1.0, 'sum': 11.0 }, 'Skeleton': { 'sstr': 10.0, 'cr': 8.0, 'sum': 18.0 }, 'BearBrown': { 'sstr': 30.0, 'cr': 9.0, 'sum': 39.0 }, 'Ram': { 'sstr': 20.0, 'cr': 5.0, 'sum': 25.0 }, 'Pig': { 'sstr': 10.0, 'cr': 2.0, 'sum': 12.0 }, 'GuardAble': { 'sstr': 19.0, 'cr': 99.0, 'sum': 118.0 }, 'Wraith': { 'sstr': 19.0, 'cr': 24.0, 'sum': 43.0 }, 'LadyLake': { 'sstr': 90.0, 'cr': 99.0, 'sum': 189.0 }, 'Scorpion': { 'sstr': 40.0, 'cr': 8.0, 'sum': 48.0 }, 'Hen': { 'sstr': 5.0, 'cr': 1.0, 'sum': 6.0 }, 'GuardBrutal': { 'sstr': 30.0, 'cr': 23.0, 'sum': 53.0 }, 'Bull': { 'sstr': 10.0, 'cr': 4.0, 'sum': 14.0 }, 'Worg': { 'sstr': 20.0, 'cr': 14.0, 'sum': 34.0 }, 'GoblinLeader': { 'sstr': 60.0, 'cr': 68.0, 'sum': 128.0 }, 'ForestGiant': { 'sstr': 60.0, 'cr': 76.0, 'sum': 136.0 }, 'HellHorse': { 'sstr': 72.0, 'cr': 9.0, 'sum': 81.0 }, 'SonOfNogump': { 'sstr': 30.0, 'cr': 6.0, 'sum': 36.0 }, 'Octopus': { 'sstr': 40.0, 'cr': 9.0, 'sum': 49.0 }, 'Spider': { 'sstr': 40.0, 'cr': 10.0, 'sum': 50.0 }, 'Crocodile': { 'sstr': 65.0, 'cr': 9.0, 'sum': 74.0 }, 'Anadonda': { 'sstr': 30.0, 'cr': 13.0, 'sum': 43.0 }, 'LavaSpider': { 'sstr': 40.0, 'cr': 13.0, 'sum': 53.0 }, 'GuardSpiritGoodLenient': { 'sstr': 15.0, 'cr': 6.0, 'sum': 21.0 }, 'BoarFo': { 'sstr': 34.0, 'cr': 14.0, 'sum': 48.0 }, 'Salesman': { 'sstr': 99.0, 'cr': 70.0, 'sum': 169.0 }, 'Lamb': { 'sstr': 5.0, 'cr': 1.0, 'sum': 6.0 }, 'LavaCreature': { 'sstr': 90.0, 'cr': 16.0, 'sum': 106.0 }, 'GuardTough': { 'sstr': 19.0, 'cr': 20.0, 'sum': 39.0 }, 'GuideHots': { 'sstr': 99.0, 'cr': 99.0, 'sum': 198.0 }, 'CatWild': { 'sstr': 20.0, 'cr': 2.0, 'sum': 22.0 }, 'KingCobra': { 'sstr': 99.0, 'cr': 87.0, 'sum': 186.0 }, 'HellScorpion': { 'sstr': 70.0, 'cr': 18.0, 'sum': 88.0 }, 'EagleSpirit': { 'sstr': 50.0, 'cr': 15.0, 'sum': 65.0 }, 'Foal': { 'sstr': 5.0, 'cr': 3.0, 'sum': 8.0 }, 'SpawnUttacha': { 'sstr': 4.0, 'cr': 12.0, 'sum': 16.0 }, 'Zombie': { 'sstr': 20.0, 'cr': 8.0, 'sum': 28.0 }, 'BlueWhale': { 'sstr': 40.0, 'cr': 18.0, 'sum': 58.0 }, 'GuardSpiritAble': { 'sstr': 19.0, 'cr': 8.0, 'sum': 27.0 }, 'BlackWolf': { 'sstr': 20.0, 'cr': 6.0, 'sum': 26.0 }, 'Bartender': { 'sstr': 99.0, 'cr': 79.0, 'sum': 178.0 }, 'MagranonJuggernaut': { 'sstr': 20.0, 'cr': 96.0, 'sum': 116.0 }, 'SealCub': { 'sstr': 10.0, 'cr': 1.0, 'sum': 11.0 }, 'DragonWhite': { 'sstr': 70.0, 'cr': 100.0, 'sum': 170.0 }, 'DrakeGreen': { 'sstr': 50.0, 'cr': 96.0, 'sum': 146.0 }, 'Dolphin': { 'sstr': 40.0, 'cr': 9.0, 'sum': 49.0 }, 'Rooster': { 'sstr': 10.0, 'cr': 1.0, 'sum': 11.0 }, 'HyenaLabila': { 'sstr': 40.0, 'cr': 14.0, 'sum': 54.0 }, 'Troll': { 'sstr': 39.0, 'cr': 12.0, 'sum': 51.0 }, 'EvilSanta': { 'sstr': 99.0, 'cr': 99.0, 'sum': 198.0 }, 'IncarnationLibila': { 'sstr': 40.0, 'cr': 86.0, 'sum': 126.0 }, 'GuardSpiritEvilLenient': { 'sstr': 15.0, 'cr': 6.0, 'sum': 21.0 }, 'SharkHuge': { 'sstr': 40.0, 'cr': 12.0, 'sum': 52.0 }, 'BrownCow': { 'sstr': 10.0, 'cr': 1.0, 'sum': 11.0 }, 'Crab': { 'sstr': 20.0, 'cr': 5.0, 'sum': 25.0 }, 'DragonRed': { 'sstr': 60.0, 'cr': 100.0, 'sum': 160.0 }, 'DrakeRed': { 'sstr': 40.0, 'cr': 95.0, 'sum': 135.0 }, 'EasterBunny': { 'sstr': 20.0, 'cr': 50.0, 'sum': 70.0 }, 'Calf': { 'sstr': 5.0, 'cr': 3.0, 'sum': 8.0 }, 'BearBlack': { 'sstr': 30.0, 'cr': 9.0, 'sum': 39.0 }, 'TrollKing': { 'sstr': 45.0, 'cr': 86.0, 'sum': 131.0 }, 'DragonBlue': { 'sstr': 60.0, 'cr': 100.0, 'sum': 160.0 }, 'Unicorn': { 'sstr': 60.0, 'cr': 11.0, 'sum': 71.0 }, 'Goblin': { 'sstr': 26.0, 'cr': 6.0, 'sum': 32.0 }, 'Kid': { 'sstr': 5.0, 'cr': 3.0, 'sum': 8.0 }, 'Dog': { 'sstr': 15.0, 'cr': 3.0, 'sum': 18.0 }, 'DrakeWhite': { 'sstr': 35.0, 'cr': 95.0, 'sum': 130.0 }, 'SeaSerpent': { 'sstr': 80.0, 'cr': 76.0, 'sum': 156.0 }, 'Deer': { 'sstr': 10.0, 'cr': 2.0, 'sum': 12.0 }, 'Seal': { 'sstr': 10.0, 'cr': 7.0, 'sum': 17.0 }, 'GuardLenient': { 'sstr': 15.0, 'cr': 99.0, 'sum': 114.0 }, 'Cyclops': { 'sstr': 55.0, 'cr': 86.0, 'sum': 141.0 }, 'Chicken': { 'sstr': 5.0, 'cr': 1.0, 'sum': 6.0 }, 'DragonBlack': { 'sstr': 70.0, 'cr': 100.0, 'sum': 170.0 }, 'GorillaMagranon': { 'sstr': 30.0, 'cr': 14.0, 'sum': 44.0 } };

function rollGaussian(skill, difficulty) {
    var slide = (Math.pow(skill, 3) - Math.pow(difficulty, 3)) / 50000 + (skill - difficulty);
    var w = 30 - Math.abs(skill - difficulty) / 4;

    var attempts = 0;
    var result = 0;
    while (true) {
        result = standardNormal() * (w + Math.abs(slide) / 6) + slide;
        var rejectCutoff = standardNormal() * (w - Math.abs(slide) / 6) + slide;
        if (slide > 0) {
            if (result > rejectCutoff + Math.max(100 - slide, 0)) {
                result = -1000;
            }
        } else if (result < rejectCutoff - Math.max(100 + slide, 0)) {
            result = -1000;
        }
        attempts += 1;
        if (attempts === 100) {
            if (result > 100) {
                return 90 + Math.random() * 5;
            }
            if (result < -100) {
                return -90 - Math.random() * 5;
            }
        }

        if (result > -100 && result < 100) {
            break;
        }
    }
    return result;
}

// Rune "increase skill level on skill checks": + x% of what is missing to 100 (Skill.checkAdvance).
// Works only for rolls made with the tool that holds the rune.
function withRune(skill, percent) {
    return percent > 0 ? skill + (100 - skill) * percent / 100 : skill;
}

function skillCheck(_ref) {
    var difficulty = _ref.difficulty,
        skill = _ref.skill,
        ql = _ref.ql,
        bonus = _ref.bonus,
        woundFactor = _ref.woundFactor;

    bonus = bonus || 0;
    var effective;
    if (ql === undefined) {
        effective = effectiveSkill(skill, bonus);
    } else {
        effective = effectiveWithItem(skill, ql, bonus, _ref.signedBonus);
    }
    if (woundFactor !== undefined) {
        effective = Math.max(1, effective * woundFactor);
    }
    effective = withRune(effective, _ref.runeCheck);
    return rollGaussian(effective, difficulty);
}

function calcRareQuality(power, bonus) {
    return _rareQuality(power, bonus, 3, 100.0);
}

function calcOreRareQuality(power, bonus) {
    var fiddle = 108.428;
    var numbBonus = 2;
    return _rareQuality(power, bonus, numbBonus, fiddle);
}

function _rareQuality(power, bonus, numbBonus, fiddle) {
    if (bonus > 0) {
        var val = fiddle - power;
        var square = val * val;
        var n = square / 1000;
        var mod = Math.min(n * 1.25, 1.0);
        bonus = bonus * 3 / numbBonus * mod;
    }
    return Math.max(Math.min(99.999, power + bonus), 1);
}

// Body stamina rolls once with every Mining, Digging, Woodcutting and Milling roll, with the same difficulty
// (Skill.checkAdvance). Tool, runes and bonuses do not matter. Keys: activity and difficulty; names are in compiled.v60g.js.
var STAMINA = ['mine1', 'mine2', 'mine3', 'mine10', 'mine20', 'mine30', 'mine35', 'mine40', 'mine45',
    'dig0', 'dig10', 'dig20', 'dig30', 'dig35', 'dig40', 'flat30', 'pave40',
    'log2', 'log4', 'log5', 'log12', 'log15', 'log18', 'log20', 'fell2', 'fell6', 'fell10', 'fell14', 'kind1', 'mill5', 'mill10', 'mill15', 'mill25', 'mill50'];
function staminaKind(key) {
    return key.replace(/[0-9]+$/, '');
}
function staminaDifficulty(key, p, slope) {
    var kind = staminaKind(key), base = parseFloat(key.slice(kind.length));
    return kind === 'dig' ? digDifficulty(base, slope) : kind === 'kind' || kind === 'mill' ? base + Math.max(0, p.alcohol || 0) : base;
}
// Skillgain per second of work: creation (kindling, milling) counts a third of the action time.
// Grinding rock salt rolls again for every extra piece of salt (ItemBehaviour.handleRecipe).
function staminaRate(key, p) {
    var kind = staminaKind(key);
    if (kind !== 'kind' && kind !== 'mill') {
        return 1;
    }
    function more(x) {
        return Math.max(0, Math.min(100, Math.floor(p.milling || 1) - x + 1)) / 100;
    }
    return (key === 'mill50' ? 2 + more(20) * (1 + more(50)) : 1) / 3;
}
// Difficulty of digging: the tile, 1 and every full 5 of the steepest slope at the corner. Flattening is always 30.
function digDifficulty(tile, slope) {
    return tile === 'flat' ? 30 : 1 + Math.floor(Math.max(0, slope || 0) / 5) + parseFloat(tile);
}
var KINDLING = 1;
var REED_PEN = 10;
// Difficulties of repairable items that are quick to make in bulk; the names are in compiled.v60g.js.
var REPAIRS = ['1', '5', '10', '15', '20', '25', '30', '35', '40', '45', '50', '60', '65', '80', '95'];
function repairDifficulty(p) {
    return p.item === 'custom' ? Math.max(1, p.difficulty || 1) : parseFloat(p.item);
}
// Items are "difficulty" or "difficulty x weight factor" (over 200 kg: 2, over 300 kg: 3).
function repairWeight(p) {
    return p.item === 'custom' ? 1 : +(String(p.item).split('x')[1] || 1);
}
// Item.getRepairTime in whole seconds. The first second gives no roll and the last bit of damage goes away
// without one (ItemBehaviour, action 162), so a repair of n seconds has n - 1 rolls.
function repairSeconds(skill, difficulty, damage, ql, metal, weight) {
    var lost = ql * (1 - Math.max(1, 100 - damage) / 100);
    var time = Math.floor(Math.max(20, (damage + lost) * weight / 4 * (100 - successChance(skill, difficulty))));
    return Math.max(1, Math.floor(Math.min(32767, Math.floor(time * metal + 1e-6)) / 10));
}
// The QL lost by one repair (Item.repair). power(): the result of one Repairing roll.
function repairLoss(o, power) {
    var ql = o.ql, damage = o.damage;
    for (var i = 1; i < o.seconds; i++) {
        var missing = ql - ql * Math.max(1, 100 - damage) / 100;
        ql = Math.max(1, ql - missing * (100 - power()) / 125 / o.seconds / (o.rarity + 1) * o.rune);
        damage -= o.damage / o.seconds;
    }
    return o.ql - ql;
}
function lossSetup(p, change) {
    var o = { skill: Math.max(1, p.skill || 1), damage: Math.min(99.99, Math.max(0, p.damage || 0)), ql: Math.min(100, Math.max(1, p.item_ql || 1)),
        difficulty: repairDifficulty(p), weight: repairWeight(p), metal: p.metal || 1, rarity: p.rarity || 0, rune: 1 - (p.rune_repair || 0) / 100 };
    Object.keys(change || {}).forEach(function (k) { o[k] = change[k]; });
    o.seconds = repairSeconds(o.skill, o.difficulty, o.damage, o.ql, o.metal, o.weight);
    return o;
}
var calculator = {
    fixed: function fixed(_ref2) {
        var skill = _ref2.skill,
            difficulty = _ref2.difficulty,
            bonus = _ref2.bonus,
            ql = _ref2.ql,
			benediction = _ref2.benediction,
            religion = _ref2.religion,
            woundFactor = _ref2.woundFactor;

        if (ql === 0) {
            ql = undefined;
        }
        // A successful Religion roll adds result / 10 to the bonus (Skill.checkAdvance).
        if (religion > 0) {
            bonus += Math.max(0, skillCheck({ skill: religion, difficulty: difficulty })) / 10;
        }
		return skillCheck({ skill: skill, difficulty: difficulty, bonus: bonus, ql: ql, woundFactor: woundFactor }) + (benediction ? 5 : 0);
    },
    mining: function mining(_ref3) {
        var skill = _ref3.skill,
            difficulty = _ref3.difficulty,
            pick_ql = _ref3.pick_ql,
            pick_skill = _ref3.pick_skill;

        // The Pickaxe skill has its own roll with the same difficulty and QL, without any bonus.
        if (_ref3.which === 'pickaxe') {
            return skillCheck({ skill: skill, ql: pick_ql, difficulty: difficulty, runeCheck: _ref3.rune_check });
        }
        var bonus = skillCheck({ skill: pick_skill, ql: pick_ql, difficulty: difficulty, runeCheck: _ref3.rune_check }) / 5;
        return skillCheck({ skill: skill, difficulty: difficulty, bonus: bonus, ql: pick_ql, signedBonus: true, runeCheck: _ref3.rune_check });
    },
    mining_ql: function mining_ql(_ref4) {
        var skill = _ref4.skill,
            difficulty = _ref4.difficulty,
            pick_ql = _ref4.pick_ql,
            pick_skill = _ref4.pick_skill,
            pick_rarity = _ref4.pick_rarity,
            vein_ql = _ref4.vein_ql,
            imbue = _ref4.imbue,
            rune = _ref4.rune;

        var power = Math.max(1.0, calculator.mining({ skill: skill, difficulty: difficulty, pick_ql: pick_ql, pick_skill: pick_skill, rune_check: _ref4.rune_check }));

        var imbueEnhancement = 1.0 + 0.23047 * imbue / 100;
        if (skill * imbueEnhancement < power) {
            power = skill * imbueEnhancement;
        }

        var max = Math.min(100, 20 + vein_ql * imbueEnhancement + pick_rarity);
        power = Math.min(power, max);
        var orePower = calcOreRareQuality(power * (1 + rune), pick_rarity);
        return orePower;
    },
    farming: function farming(_ref5) {
        var skill = _ref5.skill,
            difficulty = _ref5.difficulty,
            rake_ql = _ref5.rake_ql,
            rake_skill = _ref5.rake_skill,
            nature_skill = _ref5.nature_skill;

        var bonus = skillCheck({ skill: rake_skill, ql: rake_ql, difficulty: difficulty, runeCheck: _ref5.rune_check });
        var nature_bonus = rollGaussian(nature_skill, difficulty) / 10;
        bonus += Math.max(0, nature_bonus);

        return skillCheck({ skill: skill, ql: rake_ql, difficulty: difficulty, bonus: bonus, runeCheck: _ref5.rune_check });
    },
    // Digging and Shovel roll separately, with the same difficulty and QL and no bonus (Terraforming.dig, Flattening),
    // so one formula serves both.
    digging: function digging(p) {
        return rollGaussian(withRune(effectiveWithItem(p.skill, p.shovel_ql, 0), p.rune_check), digDifficulty(p.difficulty, p.digging_slope));
    },
    meditation: function meditation(_ref7) {
        var skill = _ref7.skill,
            rug_ql = _ref7.rug_ql,
            path_level = _ref7.path_level,
            nature_skill = _ref7.nature_skill,
            medi_cooldown = _ref7.medi_cooldown,
            medi_tile = _ref7.medi_tile;

        var difficulty = 5;

        if (medi_tile) {
            difficulty = 10;
            if (!medi_cooldown) {
                if (path_level * 10 - skill < 30 || skill > 90) {
                    difficulty = 1 + path_level * 10;
                } else {
                    difficulty = 1 + path_level * 3;
                }
            }
        }
        var nature_bonus = rollGaussian(nature_skill, difficulty) / 10;
        var bonus = Math.max(0, nature_bonus);

        return skillCheck({ skill: skill, ql: rug_ql, bonus: bonus, difficulty: difficulty });
    },
    creation: function creation(_ref8) {
        var skill = _ref8.skill,
            difficulty = _ref8.difficulty,
            tool_ql = _ref8.tool_ql,
            tool_skill = _ref8.tool_skill,
            material_ql = _ref8.material_ql,
            imbue = _ref8.imbue,
            tool_rarity = _ref8.tool_rarity,
            parent_skill = _ref8.parent_skill;

        var bonus = 0;
        if (tool_skill > 0) {
            bonus += Math.max(-10, rollGaussian(tool_skill, difficulty));
        }
        if (parent_skill > 0) {
            bonus += Math.max(0, rollGaussian(parent_skill, difficulty) / 10);
        }
        var power = skillCheck({ skill: skill, ql: tool_ql, bonus: bonus, difficulty: difficulty, runeCheck: _ref8.rune_check });
        var imbueEnhancement = 1.0 + 0.23047 * imbue / 100;
        var itq = power * imbueEnhancement;
        if (material_ql < itq) {
            itq = Math.max(1.0, material_ql);
        }
        if (tool_rarity > 0 && power > 0) {
            itq = calcRareQuality(itq, tool_rarity);
        }
        return itq;
    },
    // Chopping a felled tree into logs (MethodsItems.chop): separate rolls for Woodcutting and the tool skill,
    // with the same difficulty and QL. Only the hatchet gets a bonus from its parent skill (Axes, result / 10).
    chopping: function chopping(p) {
        var bonus = p.which === 'hatchet' && p.axes > 0 ? Math.max(0, skillCheck({ skill: p.axes, difficulty: p.difficulty })) / 10 : 0;
        return skillCheck({ skill: p.skill, difficulty: p.difficulty, bonus: bonus, ql: p.tool_ql, runeCheck: p.rune_check });
    },
    // Making kindling from a log (SimpleCreationEntry): the item difficulty is 1 and the alcohol level is added to it.
    // Axes give no bonus from their own skill; the roll of any other tool's skill (sober, difficulty 1) is added.
    kindling: function kindling(p) {
        var bonus = p.tool === 'other' && p.tool_skill > 0 ? Math.max(-10, rollGaussian(p.tool_skill, KINDLING)) : 0;
        return skillCheck({ skill: p.skill, difficulty: KINDLING + p.alcohol, bonus: bonus, ql: p.tool_ql, signedBonus: true, runeCheck: p.rune_check });
    },
    // Making a reed pen (SimpleCreationEntry): the created item's skill and the tool's skill are both Carving knife.
    // First comes the tool's roll (sober, difficulty 10, knife QL ignored), then the main one with that roll as a bonus.
    reed_pen: function reed_pen(p) {
        var bonus = Math.max(-10, rollGaussian(p.skill, REED_PEN));
        return skillCheck({ skill: p.skill, difficulty: REED_PEN + p.alcohol, bonus: bonus, ql: p.tool_ql, signedBonus: true, runeCheck: p.rune_check });
    },
    stamina: function stamina(p) {
        return rollGaussian(Math.max(1, p.skill), staminaDifficulty(p.activity, p, p.digging_slope));
    },
    // Repairing an item (Item.repair): one roll every second, no tool, the difficulty is that of creating the item.
    repairing: function repairing(p) {
        return rollGaussian(Math.max(1, p.skill), repairDifficulty(p));
    },
    // The setup is prepared once per simulation in getData.
    repair_loss: function repair_loss(p) {
        return repairLoss(p.loss, function () { return rollGaussian(p.loss.skill, p.loss.difficulty); });
    },
    woodcutting_ql: function woodcutting_ql(_ref9) {
        var skill = _ref9.skill,
            difficulty = _ref9.difficulty,
            hatchet_ql = _ref9.hatchet_ql,
            hatchet_skill = _ref9.hatchet_skill,
            imbue = _ref9.imbue;

        var hatchet_bonus = skillCheck({ difficulty: difficulty, skill: hatchet_skill, ql: hatchet_ql, runeCheck: _ref9.rune_check });
        var bonus = Math.max(0, hatchet_bonus);

        var ql = skillCheck({ difficulty: difficulty, skill: skill, ql: hatchet_ql, bonus: bonus, runeCheck: _ref9.rune_check });
        ql = Math.max(1, ql);
        var imbueEnhancement = 1 + 0.23047 * imbue / 100;
        var woodc = skill * imbueEnhancement;
        if (woodc < ql) {
            ql = woodc;
        }
        if (ql === 1) {
            ql = Math.max(skill, 1 + Math.random() * 10 * imbueEnhancement);
        }
        return ql;
    },
    imping: function imping(_ref10) {
        var skill = _ref10.skill,
            target_ql = _ref10.target_ql,
            tool_ql = _ref10.tool_ql,
            tool_skill = _ref10.tool_skill,
            parent_skill = _ref10.parent_skill;

        var bonus = 0;
        if (tool_skill > 0) {
            bonus += Math.max(0, skillCheck({ skill: tool_skill, ql: tool_ql, difficulty: target_ql, runeCheck: _ref10.rune_check }));
        }
        if (parent_skill > 0) {
            bonus += Math.max(0, skillCheck({ skill: parent_skill, difficulty: target_ql }) / 10);
        }

        return skillCheck({ skill: skill, difficulty: target_ql, ql: tool_ql, bonus: bonus, runeCheck: _ref10.rune_check });
    },
    smithing_ql: function smithing_ql(_ref11) {
        var skill = _ref11.skill,
            start_ql = _ref11.start_ql,
            target_ql = _ref11.target_ql,
            target_rarity = _ref11.target_rarity,
            pelt_ql = _ref11.pelt_ql,
            pelt_imbue = _ref11.pelt_imbue,
            whetstone_ql = _ref11.whetstone_ql,
            whetsone_imbue = _ref11.whetsone_imbue,
            hammer_ql = _ref11.hammer_ql,
            hammer_skill = _ref11.hammer_skill,
            hammer_imbue = _ref11.hammer_imbue,
            lump_ql = _ref11.lump_ql,
            lump_imbue = _ref11.lump_imbue,
            parent_skill = _ref11.parent_skill,
            is_double = _ref11.is_double,
            use_title = _ref11.use_title;


        var items = [{ ql: lump_ql, imbue: lump_imbue }, { ql: hammer_ql, skill: hammer_skill, imbue: hammer_imbue, rune_check: _ref11.rune_check }, { ql: 100 }, { ql: whetstone_ql, imbue: whetsone_imbue }, { ql: pelt_ql, imbue: pelt_imbue }];
        var steps = 0;
        var ql = start_ql;
        var highest_ql = start_ql;
        while (true) {
            steps++;
            if (steps % 100 == 0 && ql < start_ql) {
                return -100;
            }
            var item = items[Math.floor(Math.random() * items.length)];
            var tool_ql = item.ql;
            var imbue = item.imbue || 0;
            var tool_skill = item.skill || 0;
            var imbueEnhancement = 1.0 + imbue / 100;
            var improveBonus = 0.23047 * imbueEnhancement;

            var max = skill + (100 - skill) * improveBonus;
            var diff = Math.max(0, max - ql);

            var bonus = Math.max(0, skillCheck({ skill: parent_skill, difficulty: ql }) / 10);
            var power = skillCheck({ skill: skill, difficulty: ql, ql: tool_ql, bonus: bonus, runeCheck: item.rune_check });

            var mod = (100 - ql) / 20 / 100 * (Math.random() + Math.random() + Math.random() + Math.random()) / 2;

            if (power < 0) {
                continue;
            }

            if (diff < 0) {
                mod *= 0.01;
            }
            if (ql < highest_ql) {
                mod *= 2;
            }
            if (is_double) {
                mod *= 2;
            }
            // if (is_arrow){
            //     mod *= 2;
            // }
            if (use_title) {
                mod *= 1.3;
            }
            if (target_rarity > 0) {
                mod *= 1 + target_rarity * 0.1;
            }

            var actionPower = mod * Math.max(1, diff);
            ql = Math.min(100, ql + actionPower);
            if (ql > highest_ql) {
                highest_ql = ql;
            }
            if (ql >= target_ql) {
                break;
            }
        }

        return steps;
    },
    taming: function taming(_ref12) {
        var skill = _ref12.skill,
            soul = _ref12.soul,
            target = _ref12.target,
            modifier = _ref12.modifier,
            age = _ref12.age,
            is_fo = _ref12.is_fo,
            is_hots = _ref12.is_hots,
            is_tamed = _ref12.is_tamed;

        var targetData = mobsTaming[target];
        if (!targetData) {
            throw new Error('unknown mob', target);
        }

        var targetSstr = targetData.sstr;
        var targetCR = targetData.cr * modifier * age;
        if (is_tamed) {
            targetCR = targetCR / 2;
        }
        if (is_hots) {
            targetCR = 20;
        }

        var bonus = Math.max(0, skillCheck({
            skill: soul,
            difficulty: targetSstr + 5,
            bonus: -targetCR
        }));

        if (is_fo) {
            bonus += 20;
        }
        return skillCheck({
            skill: skill,
            difficulty: targetSstr + targetCR,
            bonus: bonus
        });
    },
    fileting: function fileting(_ref13) {
        var skill = _ref13.skill,
            difficulty = _ref13.difficulty,
            knife_ql = _ref13.knife_ql,
            knife_skill = _ref13.knife_skill,
            knives_skill = _ref13.knives_skill,
            cooking_skill = _ref13.cooking_skill;

        // Difficulty is the damage of the meat, at least 1 (Skill.checkAdvance).
        difficulty = Math.max(1, difficulty);
        var knives_bonus = Math.max(0, skillCheck({ skill: knives_skill, difficulty: 10 }));
        var bonus = skillCheck({ skill: knife_skill, difficulty: 10, bonus: knives_bonus / 10 });
        bonus += Math.max(0, skillCheck({ difficulty: difficulty, skill: cooking_skill }) / 10);

        return skillCheck({ skill: skill, difficulty: difficulty, bonus: bonus, ql: knife_ql, signedBonus: true, runeCheck: _ref13.rune_check });
    },
    forestry: function forestry(_ref14) {
        var skill = _ref14.skill,
            sickle_skill = _ref14.sickle_skill,
            sickle_ql = _ref14.sickle_ql;

        var bonus = Math.max(1, skillCheck({ difficulty: 1, skill: sickle_skill, ql: sickle_ql, runeCheck: _ref14.rune_check }));
        return skillCheck({ skill: skill, bonus: bonus, ql: sickle_ql, difficulty: skill - 10, runeCheck: _ref14.rune_check });
    },
	shearing: function shearing(_ref666) {
        var skill = _ref666.skill,
            scissor_ql = _ref666.scissor_ql,
			sheepAge = _ref666.sheepAge;

		var diff = skill;
		var ageDiffBonus = 5;
		if (sheepAge < 3) {
			ageDiffBonus = 30;
		} else if (sheepAge < 8) {
			ageDiffBonus = 25;
		} else if (sheepAge < 12) {
			ageDiffBonus = 20;
		} else if (sheepAge < 30) {
			ageDiffBonus = 15;
		} else if (sheepAge < 40) {
			ageDiffBonus = 10;
		}
		
		diff = skill - ageDiffBonus;
		
        return skillCheck({ skill: skill, ql: scissor_ql, difficulty: diff, runeCheck: _ref666.rune_check });
    }
	
};

// Skill.doSkillGainOld: below skill 20 every successful roll counts, from 20 up only 0-40.
function isGain(power, skill) {
    return skill < 20 ? power >= 0 : power > 0 && power < 40;
}
// Modes whose result is a QL or a number of steps, not the roll itself.
var RESULT_KINDS = { mining_ql: true, woodcutting_ql: true, smithing_ql: true, creation: true, repair_loss: true };

function getData(_ref15) {
    var kind = _ref15.kind,
        count = _ref15.count,
        params = _ref15.params,
        rounding = _ref15.rounding;

    var roundFunc = rounding == 'down' ? function (x) {
        return Math.floor(x);
    } : function (x) {
        return Math.round(x);
    };
    var rolls = {}, gains = {};
    // Benediction (+5) is added after the roll, so skillgain depends on the roll without it.
    var shift = kind === 'fixed' && params.benediction ? 5 : 0;
    var low = params.skill < 20 && !RESULT_KINDS[kind];
    var handler = calculator[kind];
    var loss = kind === 'repair_loss', step_ql = 1;
    if (loss) {
        params.loss = lossSetup(params);
        count = Math.min(count, Math.max(2000, Math.floor(4e6 / params.loss.seconds)));
        // Losses are often below 1 QL: the bars are 1, 2 or 5 x 10^n wide, about 1/150 of the average.
        var raw = Math.max(1e-4, averageLoss(params.loss)) / 150, unit = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
        step_ql = unit * (raw / unit < 2 ? 1 : raw / unit < 5 ? 2 : 5);
    }
    var step = Math.max(1000, count / 100);
    console.info('params', params);
    setProgress(0);
    for (var i = 0; i < count; i++) {
        var _power = handler(params);
        if (i % step === 0) {
            setProgress(i / count);
        }
        var gained = isGain(_power - shift, low ? params.skill : 100);
        _power = loss ? +(Math.round(_power / step_ql) * step_ql).toFixed(6) : roundFunc(_power);
        if (rolls[_power] === undefined) {
            rolls[_power] = 0;
            gains[_power] = 0;
        }
        rolls[_power] += 1;
        if (gained) {
            gains[_power] += 1;
        }
    }
    setProgress(1);
    var data = [];
    var _iteratorNormalCompletion = true;
    var _didIteratorError = false;
    var _iteratorError = undefined;

    try {
        for (var _iterator = Object.keys(rolls)[Symbol.iterator](), _step; !(_iteratorNormalCompletion = (_step = _iterator.next()).done); _iteratorNormalCompletion = true) {
            var _power2 = _step.value;

            data.push({ power: +_power2, frequency: rolls[_power2] / count, count: rolls[_power2], gain: gains[_power2], shift: shift, low: low, loss: loss });
        }
    } catch (err) {
        _didIteratorError = true;
        _iteratorError = err;
    } finally {
        try {
            if (!_iteratorNormalCompletion && _iterator.return) {
                _iterator.return();
            }
        } finally {
            if (_didIteratorError) {
                throw _iteratorError;
            }
        }
    }

    return data;
}

function setProgress(progress) {
    postMessage({ message: 'progress', progress: progress });
}

// ---- Hint: which difficulty / wound gives the most skillgain rolls ----
// Integrated over the rollGaussian distribution, no random sampling.
function erf(x) {
    var t = 1 / (1 + 0.3275911 * Math.abs(x));
    var y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return x < 0 ? -y : y;
}
function cdf(x) {
    return 0.5 * (1 + erf(x / Math.SQRT2));
}
// Calls visit(result, weight) over the whole distribution; the weights do not sum to 1.
function eachOutcome(skill, difficulty, visit) {
    var slide = (Math.pow(skill, 3) - Math.pow(difficulty, 3)) / 50000 + (skill - difficulty);
    var width = 30 - Math.abs(skill - difficulty) / 4;
    var a = Math.max(0.01, Math.abs(width + Math.abs(slide) / 6)), b = Math.max(0.01, Math.abs(width - Math.abs(slide) / 6));
    for (var r = -99.75; r < 100; r += 0.5) {
        var z = (r - slide) / a;
        var keep = slide > 0 ? 1 - cdf((r - Math.max(100 - slide, 0) - slide) / b) : cdf((r + Math.max(100 + slide, 0) - slide) / b);
        visit(r, Math.exp(-z * z / 2) * keep);
    }
}
function gainChance(p, difficulty, wounds) {
    var bonus = p.bonus || 0;
    if (p.religion > 0) {
        var rs = 0, rw = 0;
        eachOutcome(p.religion, Math.max(1, difficulty), function (r, q) {
            rw += q;
            rs += q * Math.max(0, r);
        });
        bonus += rw > 0 ? rs / rw / 10 : 0;
    }
    var skill = p.ql ? effectiveWithItem(p.skill, p.ql, bonus) : effectiveSkill(p.skill, bonus);
    skill = Math.max(1, skill * Math.max(0, 1 - wounds / 100 * 65535 / 50000));
    var hit = 0, all = 0;
    eachOutcome(skill, difficulty, function (r, q) {
        all += q;
        if (isGain(r, p.skill)) {
            hit += q;
        }
    });
    return all > 0 ? 100 * hit / all : 0;
}
function getHint(p) {
    var links = 3 * (p.links || 0), wounds = Math.max(0, p.wounds || 0), d, i;
    if (!(p.skill > 0) || !(p.difficulty > 0)) {
        return null;
    }
    var now = gainChance(p, p.difficulty, wounds);
    var byDiff = [], best = 0;
    for (d = 1; d <= 120; d++) {
        if (d - links >= 1) {
            byDiff.push([d, gainChance(p, d, wounds)]);
            best = Math.max(best, byDiff[byDiff.length - 1][1]);
        }
    }
    // Range: Channeling 10-15 above the difficulty (with links). If not all of it is
    // close to the maximum (2 pp), keep the good part (1 pp), or the whole good range if there is none.
    var band = byDiff.filter(function (e) { return p.skill - e[0] >= 10 && p.skill - e[0] <= 15; });
    var good = byDiff.filter(function (e) { return e[1] >= best - 1; });
    var range = band;
    if (!band.length || band.some(function (e) { return e[1] < best - 2; })) {
        range = band.filter(function (e) { return e[1] >= best - 1; });
        if (!range.length) {
            range = good;
        }
    }
    var lo = range[0][0], hi = range[range.length - 1][0];
    var gains = range.map(function (e) { return e[1]; });
    var hint = { now: now, best: Math.max(best, now), ok: now >= best - 1 || p.difficulty >= lo && p.difficulty <= hi };
    if (hint.ok) {
        return hint;
    }
    hint.difficulty = {
        changeFrom: lo - p.difficulty, changeTo: hi - p.difficulty,
        spellFrom: lo - links, spellTo: hi - links,
        gainFrom: Math.min.apply(null, gains), gainTo: Math.max.apply(null, gains),
        aheadFrom: p.skill - hi, aheadTo: p.skill - lo, links: links
    };
    // Wound: the smallest change that gives a near-best result at the current difficulty.
    var byWound = [], bestW = 0;
    for (i = 0; i <= 75; i++) {
        byWound.push([i, gainChance(p, p.difficulty, i)]);
        bestW = Math.max(bestW, byWound[i][1]);
    }
    if (bestW > now + 1) {
        var pw = null;
        byWound.forEach(function (e) {
            if (e[1] >= bestW - 1 && (!pw || Math.abs(e[0] - wounds) < Math.abs(pw[0] - wounds))) {
                pw = e;
            }
        });
        if (pw[1] > now) {
            hint.wound = { change: pw[0] - wounds, total: pw[0], gain: pw[1] };
        }
    }
    return hint;
}

// ---- Filleting hint: which knife QL / meat damage gives the most skillgain rolls ----
function meanGain(skill, difficulty) {
    var s = 0, w = 0;
    eachOutcome(Math.max(1, skill), difficulty, function (r, q) {
        w += q;
        s += q * Math.max(0, r);
    });
    return w > 0 ? s / w / 10 : 0;
}
// Distribution of the helper roll (knife, pickaxe) in bins of 5: list of [result, share].
function rollBins(skill, difficulty) {
    var bins = {}, all = 0;
    eachOutcome(Math.max(1, skill), difficulty, function (r, q) {
        var k = Math.floor(r / 5) * 5 + 2.5;
        bins[k] = (bins[k] || 0) + q;
        all += q;
    });
    return Object.keys(bins).map(function (k) {
        return [+k, bins[k] / all];
    }).filter(function (b) {
        return b[1] >= 0.0005;
    });
}
// Chance (%) of a skillgain roll when the effective skill depends on a helper roll.
function binnedGain(bins, difficulty, baseSkill, skillFor) {
    var total = 0;
    bins.forEach(function (b) {
        var hit = 0, sum = 0;
        eachOutcome(Math.max(1, skillFor(b[0])), difficulty, function (r, q) {
            sum += q;
            if (isGain(r, baseSkill)) {
                hit += q;
            }
        });
        total += sum > 0 ? b[1] * hit / sum : 0;
    });
    return 100 * total;
}
// Range within 1 pp of the best value, contiguous around it.
function lever(from, to, current, now, f) {
    var v = [], b = from, i;
    for (i = from; i <= to; i++) {
        v[i] = f(i);
        if (v[i] > v[b]) {
            b = i;
        }
    }
    var lo = b, hi = b;
    while (lo > from && v[lo - 1] >= v[b] - 1) {
        lo--;
    }
    while (hi < to && v[hi + 1] >= v[b] - 1) {
        hi++;
    }
    return v[b] > now + 1 && (current < lo || current > hi) ? { up: current < lo, from: lo, to: hi, gain: v[b] } : null;
}
function getFiletHint(p) {
    if (!(p.skill > 0) || !(p.knife_ql > 0) || !(p.difficulty >= 0)) {
        return null;
    }
    var bins = rollBins(effectiveSkill(p.knife_skill, meanGain(p.knives_skill, 10)), 10);
    function chance(ql, damage) {
        var d = Math.max(1, damage), cook = meanGain(p.cooking_skill, d);
        return binnedGain(bins, d, p.skill, function (r) { return withRune(effectiveWithItem(p.skill, ql, r + cook, true), p.rune_check); });
    }
    var now = chance(p.knife_ql, p.difficulty);
    var knife = lever(1, 100, p.knife_ql, now, function (ql) { return chance(ql, p.difficulty); });
    var damage = lever(0, 99, p.difficulty, now, function (d) { return chance(p.knife_ql, d); });
    return { filet: true, now: now, ok: !knife && !damage, knife: knife, damage: damage };
}

// ---- Mining hint: pickaxe QL or another vein ----
// Without glimmersteel (55) and adamantine (60): practically absent in WO, and the veins are small.
var VEINS = [1, 2, 3, 10, 20, 30, 35, 40, 45];
function getMiningHint(p) {
    if (!(p.skill > 0) || !(p.pick_ql > 0) || p.which !== 'pickaxe' && !(p.pick_skill > 0)) {
        return null;
    }
    function chance(ql, d) {
        if (p.which === 'pickaxe') {
            return binnedGain([[0, 1]], d, p.skill, function () { return withRune(effectiveWithItem(p.skill, ql, 0), p.rune_check); });
        }
        return binnedGain(rollBins(withRune(effectiveWithItem(p.pick_skill, ql, 0), p.rune_check), d), d, p.skill, function (r) {
            return withRune(effectiveWithItem(p.skill, ql, r / 5, true), p.rune_check);
        });
    }
    var now = chance(p.pick_ql, p.difficulty);
    var pick = lever(1, 100, p.pick_ql, now, function (ql) { return chance(ql, p.difficulty); });
    var gains = VEINS.map(function (d) { return chance(p.pick_ql, d); });
    var best = Math.max.apply(null, gains);
    var veins = best > now + 1 ? { list: VEINS.filter(function (d, i) { return gains[i] >= best - 1; }), gain: best } : null;
    return { mining: true, now: now, ok: !pick && !veins, pick: pick, veins: veins };
}

// ---- Digging hint: shovel QL, slope or another tile ----
var TILES = ['0', '10', '20', '30', '35', '40', 'flat'];
function getDiggingHint(p) {
    if (!(p.skill > 0) || !(p.shovel_ql > 0) || !(p.digging_slope >= 0)) {
        return null;
    }
    function chance(ql, tile, slope) {
        return binnedGain([[0, 1]], digDifficulty(tile, slope), p.skill, function () { return withRune(effectiveWithItem(p.skill, ql, 0), p.rune_check); });
    }
    var flat = p.difficulty === 'flat';
    var now = chance(p.shovel_ql, p.difficulty, p.digging_slope);
    var shovel = lever(1, 100, p.shovel_ql, now, function (ql) { return chance(ql, p.difficulty, p.digging_slope); });
    // Digging allows slopes up to 3 x Digging skill; the difficulty changes every 5.
    var top = Math.floor((p.which === 'shovel' ? 300 : Math.max(10, 3 * p.skill)) / 5);
    var slope = flat ? null : lever(0, top, Math.min(top, Math.floor(p.digging_slope / 5)), now, function (s) { return chance(p.shovel_ql, p.difficulty, 5 * s); });
    if (slope) {
        slope.from *= 5;
        slope.to *= 5;
    }
    var gains = TILES.map(function (d) { return chance(p.shovel_ql, d, p.digging_slope); });
    var best = Math.max.apply(null, gains);
    var tiles = best > now + 1 ? { list: TILES.filter(function (d, i) { return gains[i] >= best - 1; }), gain: best } : null;
    return { digging: true, now: now, ok: !shovel && !slope && !tiles, shovel: shovel, slope: slope, tiles: tiles };
}

// ---- Body stamina: the best difficulty and every activity compared ----
function getStaminaHint(p) {
    if (!(p.skill > 0) || !(p.digging >= 0) || !(p.alcohol >= 0)) {
        return null;
    }
    var gains = [], best = 0, d;
    function gain(difficulty) {
        return binnedGain([[0, 1]], Math.max(1, difficulty), p.skill, function () { return p.skill; });
    }
    for (d = 1; d <= 120; d++) {
        gains[d] = gain(d);
        best = Math.max(best, gains[d]);
    }
    var good = gains.map(function (g, i) { return g >= best - 2 ? i : 0; }).filter(Boolean);
    var steepest = Math.floor(Math.max(10, 1 + 3 * p.digging));
    var rows = STAMINA.map(function (key) {
        var row = { key: key, rate: staminaRate(key, p) }, i, top = 0, slopes;
        if (staminaKind(key) === 'dig') {
            // The best slopes that the Digging skill allows.
            var bySlope = [];
            for (i = 0; 5 * i <= steepest; i++) {
                bySlope.push(gain(staminaDifficulty(key, p, 5 * i)));
                top = Math.max(top, bySlope[i]);
            }
            slopes = bySlope.map(function (g, n) { return g >= top - 1 ? n : -1; }).filter(function (n) { return n >= 0; });
            row.slope = [5 * slopes[0], Math.min(steepest, 5 * slopes[slopes.length - 1] + 4)];
            row.difficulty = [staminaDifficulty(key, p, row.slope[0]), staminaDifficulty(key, p, row.slope[1])];
            row.gain = top;
        } else {
            d = staminaDifficulty(key, p, 0);
            row.difficulty = [d, d];
            row.gain = gain(d);
        }
        row.speed = row.gain * row.rate;
        return row;
    });
    var fastest = Math.max.apply(null, rows.map(function (r) { return r.speed; }));
    rows.sort(function (a, b) { return b.speed - a.speed; });
    d = staminaDifficulty(p.activity, p, p.digging_slope);
    var now = gain(d);
    return { stamina: true, activity: p.activity, difficulty: d, now: now, speed: now * staminaRate(p.activity, p) / fastest, best: best, from: good[0], to: good[good.length - 1], fastest: fastest, rows: rows,
        tooSteep: staminaKind(p.activity) === 'dig' && p.digging_slope > steepest ? steepest : 0 };
}

// ---- Log chopping hint: tool QL or another wood ----
var WOODS = [2, 4, 5, 12, 15, 18, 20];
var WOOD_MARGIN = 5;
function getChoppingHint(p) {
    if (!(p.skill > 0) || !(p.tool_ql > 0)) {
        return null;
    }
    function chance(ql, d) {
        var bonus = p.which === 'hatchet' && p.axes > 0 ? meanGain(p.axes, d) : 0;
        return binnedGain([[0, 1]], d, p.skill, function () { return withRune(effectiveWithItem(p.skill, ql, bonus), p.rune_check); });
    }
    var now = chance(p.tool_ql, p.difficulty);
    var tool = lever(1, 100, p.tool_ql, now, function (ql) { return chance(ql, p.difficulty); });
    var gains = WOODS.map(function (d) { return chance(p.tool_ql, d); });
    var best = Math.max.apply(null, gains);
    // Another wood is worth suggesting only when it helps clearly: the best ones are rare.
    var near = WOODS.filter(function (d, i) { return gains[i] >= best - WOOD_MARGIN; });
    var woods = best > now + WOOD_MARGIN ? { list: near, from: Math.min.apply(null, near.map(function (d) { return gains[WOODS.indexOf(d)]; })), to: best } : null;
    return { chopping: true, which: p.which, now: now, ok: !tool && !woods, tool: tool, woods: woods };
}

// ---- Kindling hint: alcohol level or tool QL ----
function getKindlingHint(p) {
    if (!(p.skill > 0) || !(p.tool_ql > 0) || !(p.alcohol >= 0)) {
        return null;
    }
    var bins = p.tool === 'other' && p.tool_skill > 0 ? rollBins(p.tool_skill, KINDLING) : [[0, 1]];
    function chance(ql, alcohol) {
        return binnedGain(bins, KINDLING + alcohol, p.skill, function (r) { return withRune(effectiveWithItem(p.skill, ql, Math.max(-10, r), true), p.rune_check); });
    }
    var now = chance(p.tool_ql, p.alcohol);
    var alcohol = lever(0, 100, p.alcohol, now, function (a) { return chance(p.tool_ql, a); });
    var tool = lever(1, 100, p.tool_ql, now, function (ql) { return chance(ql, p.alcohol); });
    return { kindling: true, now: now, ok: !alcohol && !tool, alcohol: alcohol, tool: tool };
}

// ---- Reed pen hint: alcohol level or knife QL; also the chance of the knife's own roll ----
function getReedPenHint(p) {
    if (!(p.skill > 0) || !(p.tool_ql > 0) || !(p.alcohol >= 0)) {
        return null;
    }
    var bins = rollBins(p.skill, REED_PEN);
    function chance(ql, alcohol) {
        return binnedGain(bins, REED_PEN + alcohol, p.skill, function (r) { return withRune(effectiveWithItem(p.skill, ql, Math.max(-10, r), true), p.rune_check); });
    }
    var now = chance(p.tool_ql, p.alcohol);
    var alcohol = lever(0, 100, p.alcohol, now, function (a) { return chance(p.tool_ql, a); });
    var knife = lever(1, 100, p.tool_ql, now, function (ql) { return chance(ql, p.alcohol); });
    var second = binnedGain([[0, 1]], REED_PEN, p.skill, function () { return p.skill; });
    return { reedPen: true, now: now, ok: !alcohol && !knife, alcohol: alcohol, knife: knife, second: second };
}

// ---- Repairing: skillgain rolls per repair for every item ----
// Item.getRepairTime: the time, and with it the number of rolls, grows with the damage and with the chance to fail.
function successChance(skill, difficulty) {
    if (skill > 99) {
        var c = Math.pow(skill, 3) - Math.pow(difficulty, 3);
        return Math.max(0, Math.min(100, (c / 50000 + (skill - difficulty)) / 2 + 50 + 0.5 * (skill - difficulty)));
    }
    var hit = 0, sum = 0;
    eachOutcome(Math.max(1, Math.floor(skill)), Math.floor(difficulty), function (r, q) {
        sum += q;
        hit += r > 0 ? q : 0;
    });
    return Math.floor(100 * hit / sum);
}
function getRepairHint(p) {
    if (!(p.skill > 0) || !(p.damage > 0) || !(p.item_ql > 0)) {
        return null;
    }
    var damage = Math.min(100, p.damage);
    function row(difficulty, metal, ql) {
        var seconds = repairSeconds(p.skill, difficulty, damage, Math.min(100, ql), metal, 1);
        var gain = binnedGain([[0, 1]], difficulty, p.skill, function () { return p.skill; });
        var rolls = seconds - 1;
        return { ql: ql, difficulty: difficulty, gain: gain, seconds: seconds, rolls: rolls, total: rolls * gain / 100 };
    }
    var rows = REPAIRS.map(function (key) {
        var r = row(+key, 1, p.item_ql);
        r.key = key;
        return r;
    });
    var best = Math.max.apply(null, rows.map(function (r) { return r.gain; }));
    rows.sort(function (a, b) { return b.total - a.total; });
    var difficulty = repairDifficulty(p), metal = p.metal || 1;
    var byQl = [10, 20, 50, 90].map(function (ql) { return row(difficulty, metal, ql); });
    return { repair: true, item: p.item, mine: row(difficulty, metal, p.item_ql), byQl: byQl, best: best, rows: rows };
}

// ---- QL loss: the average for this repair and what changes it ----
function averageLoss(o) {
    var sum = 0, all = 0;
    eachOutcome(o.skill, o.difficulty, function (r, q) {
        sum += r * q;
        all += q;
    });
    return repairLoss(o, function () { return sum / all; });
}
function getLossHint(p) {
    if (!(p.skill > 0) || !(p.damage > 0) || !(p.item_ql > 0)) {
        return null;
    }
    var o = lossSetup(p);
    function vary(name, values) {
        return values.map(function (v) {
            var change = {};
            change[name] = v;
            return { value: v, loss: averageLoss(lossSetup(p, change)), now: Math.abs(o[name] - v) < 1e-6 };
        });
    }
    // The same repair ten times in a row.
    var ql = o.ql;
    for (var i = 0; i < 10; i++) {
        ql -= averageLoss(lossSetup(p, { ql: ql }));
    }
    return { loss: averageLoss(o), qlLoss: true, ql: o.ql, damage: o.damage, seconds: o.seconds, after10: ql, rows: {
        skill: vary('skill', [1, 20, 50, 70, 90, 100]), damage: vary('damage', [1, 5, 10, 25, 50, 90]), ql: vary('ql', [10, 30, 50, 70, 90, 100]),
        rarity: vary('rarity', [0, 1, 2, 3]), rune: vary('rune', [1, 0.95, 0.9])
    } };
}

function hintFor(data) {
    if (data.kind === 'repair_loss') {
        return getLossHint(data.params);
    }
    if (data.kind === 'repairing') {
        return getRepairHint(data.params);
    }
    if (data.kind === 'reed_pen') {
        return getReedPenHint(data.params);
    }
    if (data.kind === 'kindling') {
        return getKindlingHint(data.params);
    }
    if (data.kind === 'chopping') {
        return getChoppingHint(data.params);
    }
    if (data.kind === 'fixed') {
        return getHint(data.params);
    }
    if (data.kind === 'mining') {
        return getMiningHint(data.params);
    }
    if (data.kind === 'stamina') {
        return getStaminaHint(data.params);
    }
    if (data.kind === 'digging') {
        return getDiggingHint(data.params);
    }
    return data.kind === 'fileting' ? getFiletHint(data.params) : null;
}

onmessage = function onmessage(evt) {
    var result = getData(evt.data);
    postMessage({ message: 'data', data: result });
    postMessage({ message: 'hint', hint: hintFor(evt.data) });
};

},{"gaussian":1}]},{},[2]);
