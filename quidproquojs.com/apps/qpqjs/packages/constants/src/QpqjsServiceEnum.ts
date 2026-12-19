export enum QpqjsServiceEnum {
  Admin = 'admin',
  Auth = 'auth',
  Design = 'design',
  Node24 = 'node24',
  Node26 = 'node26',
  Shell = 'shell',
  Test = 'test',
  TestA = 'testa',
}

export type QpqjsServiceEnumValues = `${QpqjsServiceEnum}`;
export const qpqjsServiceNames: QpqjsServiceEnum[] = Object.values(QpqjsServiceEnum) as QpqjsServiceEnum[];
