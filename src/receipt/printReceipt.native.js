import * as Print from "expo-print";
import { buildReceiptHtml } from "./buildReceiptHtml";

export async function printReceipt(receipt) {
  const html = buildReceiptHtml(receipt);
  await Print.printAsync({
    html,
  });
}
