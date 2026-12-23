export type WhatsAppExportMessage = { id:string; timestamp:string; date:string; sender:string; text:string; lineCount:number };
export type WhatsAppExportAsset = {
  id:string; category:string; configuration:string; areaValue:string; areaUnit:string;
  srRate:string; srValue:string; marketRate:string; marketValue:string; settlementRate:string; settlementValue:string; sourceSender:string;
  date:string; timestamp:string; excerpt:string; messageId:string; sourceMessageIds:string[]; reviewRequired:true;
};
export type WhatsAppMoneyMention = { id:string; amount:string; kind:string; sender:string; date:string; timestamp:string; excerpt:string; messageId:string; verified:false };
export type WhatsAppActionMention = { id:string; title:string; sender:string; date:string; timestamp:string; excerpt:string; messageId:string; reviewRequired:true };
export type WhatsAppLocationMention = { id:string; latitude:string; longitude:string; address:string; url:string; sender:string; date:string; messageId:string; excerpt:string };
export type WhatsAppContactMention = { id:string; kind:string; value:string; sender:string; date:string; messageId:string; excerpt:string; verified:false };
export type WhatsAppAddressMention = { id:string; address:string; sender:string; date:string; timestamp:string; messageId:string; excerpt:string; reviewRequired:true };
export type WhatsAppExportAnalysis = {
  messages:WhatsAppExportMessage[]; participants:string[]; firstDate:string; lastDate:string;
  assets:WhatsAppExportAsset[]; financialMentions:WhatsAppMoneyMention[]; actionMentions:WhatsAppActionMention[];
  locations:WhatsAppLocationMention[]; links:Array<{url:string;sender:string;date:string;messageId:string}>; contactMentions:WhatsAppContactMention[]; addressMentions:WhatsAppAddressMention[];
  attachments:Record<"images"|"videos"|"audio"|"documents"|"other",string[]>; messageCount:number;
};
export function parseWhatsAppExportText(text:string,fileName?:string): {chatName:string;messages:WhatsAppExportMessage[];participants:string[];messageCount:number};
export function analyzeWhatsAppExport(parsed:{messages:WhatsAppExportMessage[]},attachmentNames?:string[]): WhatsAppExportAnalysis;
