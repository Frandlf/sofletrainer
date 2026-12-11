export type Drill = 'words' | 'home' | 'symbols';
export type Duration = 15 | 30 | 60;

const words = 'the of and to in you that it he was for on are as with his they at be this have from or one had by word but not what all were we when your can said there use an each which she do how their if will up other about out many then them these so some her would make like time has look two more write go see number no way could people my than first water been call who oil its now find long down day did get come made may part over new sound take only little work know place years live me back give most very after thing our just name good sentence man think say great where help through much before line right too means old any same tell boy follow came want show also around form three small set put end does another well large must big even such because turn here why ask went men read need land different home us move try kind hand picture again change off play spell air away animal house point page letter mother answer found study still learn should world high every near add food between own below country plant last school father keep tree never start city earth eye light thought head under story saw left few while along might close something seem next hard open example begin life always those both paper together got group often run important until children side feet car mile night walk white sea began grow took river four carry state once book hear stop without second later miss idea enough eat face watch far real almost let above girl sometimes mountains cut young talk soon list song being leave family body music color stand sun questions fish area mark dog horse birds problem complete room knew since ever piece told usually friends easy heard order red door sure become top ship across today during short better best however low hours black products happened whole measure remember early waves reached listen wind rock space covered fast several hold himself toward five step morning passed vowel true hundred against pattern numeral table north slowly money map farm pulled draw voice seen cold cried plan notice south sing war ground fall king town unit figure certain field travel wood fire upon done road half ten fly gave box finally wait correct oh quickly person became shown minutes strong verb stars front feel fact inches street decided contain course surface produce building ocean class note nothing rest carefully scientists inside wheels stay green known island week less machine base ago stood plane system behind ran round boat game force brought understand warm common bring explain dry though language shape deep thousands yes clear equation yet government filled heat full hot check object am rule among noun power cannot able six size dark ball material special heavy fine pair circle include built cannot matter square syllables perhaps bill felt suddenly test direction center farmers ready anything divided general energy subject region moon return believe dance members picked simple cells paint mind love cause rain exercise eggs train blue wish drop developed window difference distance heart sit sum summer wall forest probably legs sat main winter wide written length reason kept interest arms brother race present beautiful store job edge past sign record finished discovered wild happy beside gone sky glass million west lay weather root instruments meet third months paragraph raised represent soft whether clothes flowers shall teacher held describe drive'.split(' ');

const home = 'asdf jkl; fj dk sl a; sad lad flask fall ask dad salad all shall flag glass half ash lads dash'.split(' ');
const symbols = ['()', '{}', '[]', '=>', '!=', '===', '&&', '||', '+=', '-=', '<div>', '</>', 'foo(bar)', 'a[0]', '{x:1}', 'x_y', 'a+b', '10%', '#tag', '@home', '$path', '~/', 'a/b', 'x.y', 'a:b', '"text"', "'vim'", '`code`', '!ok', 'a\\b'];

export function makePassage(drill: Drill, random: () => number = Math.random): string {
  const pool = drill === 'home' ? home : drill === 'symbols' ? symbols : words;
  return Array.from({ length: 240 }, () => pool[Math.floor(random() * pool.length)]!).join(' ');
}

export interface TypingStats {
  wpm: number;
  accuracy: number;
  correct: number;
  errors: number;
}

export class TypingSession {
  readonly target: string;
  readonly duration: Duration;
  typed = '';
  attempts = 0;
  mistakes = 0;
  startedAt: number | null = null;
  endedAt: number | null = null;

  constructor(target: string, duration: Duration) {
    this.target = target;
    this.duration = duration;
  }

  remaining(now: number): number {
    if (this.startedAt === null) return this.duration;
    return Math.max(0, this.duration - (now - this.startedAt) / 1000);
  }

  tick(now: number): boolean {
    if (this.endedAt !== null || this.startedAt === null) return false;
    if (this.remaining(now) === 0) {
      this.endedAt = this.startedAt + this.duration * 1000;
      return true;
    }
    return false;
  }

  input(character: string, now: number): boolean {
    this.tick(now);
    if (this.endedAt !== null || character.length !== 1) return false;
    if (this.startedAt === null) this.startedAt = now;
    this.attempts++;
    if (this.target[this.typed.length] !== character) this.mistakes++;
    this.typed += character;
    if (this.typed.length === this.target.length) this.endedAt = now;
    return true;
  }

  backspace(now: number): void {
    this.tick(now);
    if (this.endedAt === null) this.typed = this.typed.slice(0, -1);
  }

  stats(now: number): TypingStats {
    let correct = 0;
    for (let i = 0; i < this.typed.length; i++) {
      if (this.typed[i] === this.target[i]) correct++;
    }
    const elapsed = this.startedAt === null ? 0 : ((this.endedAt ?? now) - this.startedAt) / 1000;
    return {
      wpm: elapsed > 0 ? Math.round((correct / 5) / (elapsed / 60)) : 0,
      accuracy: this.attempts ? Math.round(((this.attempts - this.mistakes) / this.attempts) * 100) : 100,
      correct,
      errors: this.mistakes,
    };
  }
}
