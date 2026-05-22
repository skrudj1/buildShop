import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

export function createPrompt() {
  return readline.createInterface({ input, output });
}

export async function ask(prompt, rl) {
  const answer = (await rl.question(prompt)).trim();
  return answer;
}

export async function askYesNo(question, rl) {
  while (true) {
    const answer = (await ask(question, rl)).toLowerCase();
    if (answer === "y" || answer === "yes" || answer === "д" || answer === "да") {
      return true;
    }
    if (answer === "n" || answer === "no" || answer === "н" || answer === "нет") {
      return false;
    }
    console.log("Введите y (да) или n (нет).");
  }
}

export async function selectFromList(items, promptLabel, rl, formatter, options = {}) {
  if (!options.silent) {
    items.forEach((item, index) => {
      console.log(`  ${index + 1}. ${formatter(item)}`);
    });
  }

  while (true) {
    const raw = await ask(`\n${promptLabel} (1-${items.length}): `, rl);
    const num = Number.parseInt(raw, 10);
    if (Number.isInteger(num) && num >= 1 && num <= items.length) {
      return items[num - 1];
    }
    console.log(`Некорректный ввод. Укажите число от 1 до ${items.length}.`);
  }
}
