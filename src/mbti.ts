export type CognitiveFunction = "Ni" | "Ne" | "Si" | "Se" | "Ti" | "Te" | "Fi" | "Fe";

export const mbtiStacks = {
  INTJ:["Ni","Te","Fi","Se"], INTP:["Ti","Ne","Si","Fe"], ENTJ:["Te","Ni","Se","Fi"], ENTP:["Ne","Ti","Fe","Si"],
  INFJ:["Ni","Fe","Ti","Se"], INFP:["Fi","Ne","Si","Te"], ENFJ:["Fe","Ni","Se","Ti"], ENFP:["Ne","Fi","Te","Si"],
  ISTJ:["Si","Te","Fi","Ne"], ISFJ:["Si","Fe","Ti","Ne"], ESTJ:["Te","Si","Ne","Fi"], ESFJ:["Fe","Si","Ne","Ti"],
  ISTP:["Ti","Se","Ni","Fe"], ISFP:["Fi","Se","Ni","Te"], ESTP:["Se","Ti","Fe","Ni"], ESFP:["Se","Fi","Te","Ni"],
} as const satisfies Record<string, readonly [CognitiveFunction,CognitiveFunction,CognitiveFunction,CognitiveFunction]>;

export type MbtiType = keyof typeof mbtiStacks;
export const mbtiGroups = [
  ["NT", ["INTJ","INTP","ENTJ","ENTP"]],
  ["NF", ["INFJ","INFP","ENFJ","ENFP"]],
  ["SJ", ["ISTJ","ISFJ","ESTJ","ESFJ"]],
  ["SP", ["ISTP","ISFP","ESTP","ESFP"]],
] as const satisfies ReadonlyArray<readonly [string,readonly MbtiType[]]>;

export const functionPositions = ["Dominant","Auxiliary","Tertiary","Inferior"] as const;
export const functionQuestions:Record<CognitiveFunction,string> = {
  Ni:"Chi tiết nào cho thấy họ đang kết nối các dấu hiệu thành một cách hiểu hoặc hướng phát triển chính?",
  Ne:"Khi gặp thông tin mới, họ mở ra những khả năng nào? Có dấu hiệu nào cho thấy họ muốn giữ nhiều hướng cùng lúc?",
  Si:"Họ viện dẫn trải nghiệm, tiền lệ hoặc chi tiết quen thuộc nào để hiểu tình huống mới?",
  Se:"Họ nhận ra điều gì đang diễn ra trước mắt và hành động thế nào trước thông tin đó?",
  Ti:"Họ làm rõ định nghĩa hay kiểm tra tính nhất quán ở mắt xích nào trong lập luận?",
  Te:"Họ dựa vào dữ kiện hoặc tiêu chí nào để chọn một phương án và kiểm tra hiệu quả của nó?",
  Fi:"Giá trị cá nhân nào có thể giải thích lựa chọn này? Người đó có nói rõ giá trị ấy không?",
  Fe:"Họ chú ý đến phản ứng hoặc nhu cầu chung của nhóm ở chi tiết nào? Họ điều chỉnh cách tương tác ra sao?",
};
export function readMbtiType(value:unknown):MbtiType | undefined {
  if(typeof value!=="string") return;
  const type=value.trim().toUpperCase();
  if(Object.hasOwn(mbtiStacks,type)) return type as MbtiType;
}
export function mbtiStack(type:MbtiType):readonly CognitiveFunction[] {
  return mbtiStacks[type];
}
export function readMbtiFunction(type:MbtiType | undefined,value:unknown):CognitiveFunction | undefined {
  return type ? mbtiStack(type).find(fn=>fn===value) : undefined;
}
export function mbtiFields(type:MbtiType):Record<string,string> {
  const [dominant,auxiliary,tertiary,inferior]=mbtiStack(type);
  return {dominant,auxiliary,tertiary,inferior};
}
