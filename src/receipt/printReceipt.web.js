import { buildReceiptHtml } from "./buildReceiptHtml";

export async function printReceipt(receipt) {
  const html = buildReceiptHtml(receipt);
  const popup = window.open("", "retailflow-print", "width=420,height=760");

  if (!popup) {
    throw new Error("Popup blocked. Please allow popups to print the receipt.");
  }

  popup.document.open();
  popup.document.write(html);
  popup.document.close();
  popup.focus();

  await new Promise((resolve) => {
    popup.onload = resolve;
    setTimeout(resolve, 250);
  });

  popup.print();
  setTimeout(() => {
    popup.close();
  }, 300);
}
