const CONFIG = {
  API: 'https://script.google.com/macros/s/AKfycbxNlyBR_1dDa7_3hmfH5kFYvY0P3h5BerFiyGX0uO96B0pK6jD3fUzvYm-4T-viIXjb/exec', // .../exec
  KEY: '00234', // trùng với KEY trong Code.gs
  KPH: 0.03,        // dưới ngưỡng này: KPH (theo form BCTN)
  EW_S: 16,         // đương lượng S2- để tính nồng độ chuẩn
  QC: {             // tiêu chí mục 5.1 của BCTN
    nn: { mdl: 0.04, ccs: [98.5, 9.1], sp: [99.4, 14.1], rpd: 8.7 },
    nt: { mdl: 0.03, ccs: [98.8, 9.2], sp: [98.6, 16.0], rpd: 8.9 }
  }
};
