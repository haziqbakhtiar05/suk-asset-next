/**
 * Google Apps Script — Auto-Generate UTHM System/Application Evaluation Form
 * Project: AI-Based Asset Monitoring and Placement System for the Office of the Johor State Secretary
 * Student: Haziq Bakhtiar Bin Mohd Ashadi (AI240012)
 *
 * Cara Guna:
 * 1. Buka https://script.google.com -> klik "New project"
 * 2. Padam semua kod sedia ada, tampal keseluruhan skrip ini, dan klik Save (Ctrl+S)
 * 3. Klik "Run" (pilih fungsi createUthmEvaluationForm) -> Benarkan kebenaran Google
 * 4. Lihat Execution Log di bawah untuk dapatkan:
 *    - Link Google Form untuk dihantar kepada Stakeholder (Published URL)
 *    - Link untuk Edit Google Form (Edit URL)
 *    - Link Google Sheet keputusan automatik (Response Sheet URL)
 */

function createUthmEvaluationForm() {
  var form = FormApp.create('SYSTEM/APPLICATION EVALUATION FORM - UTHM (SUK JOHOR)');

  form.setDescription(
    'UNIVERSITI TUN HUSSEIN ONN MALAYSIA (FSKTM)\n' +
    'SYSTEM / APPLICATION EVALUATION FORM (USER ACCEPTANCE TESTING)\n\n' +
    'PROJECT INFORMATION:\n' +
    '• Project Title: AI-Based Asset Monitoring and Placement System for the Office of the Johor State Secretary\n' +
    '• Student Name: Haziq Bakhtiar Bin Mohd Ashadi\n' +
    '• Matric No.: AI240012\n' +
    '• Programme: Bachelor of Information Technology with Honours\n' +
    '• Supervisor: Ts. Dr. Suziyanti Binti Marjudi\n\n' +
    'INSTRUCTIONS:\n' +
    'Please evaluate the developed system by indicating your level of agreement using the following scale:\n' +
    '1 = Strongly Disagree | 2 = Disagree | 3 = Neutral | 4 = Agree | 5 = Strongly Agree'
  );

  form.setCollectEmail(false);
  form.setProgressBar(true);
  form.setConfirmationMessage(
    'Thank you / Terima kasih! Your evaluation has been recorded and will be used for academic UAT analysis at UTHM.'
  );

  // ==================== SECTION 1: EVALUATOR INFORMATION ====================
  form.addSectionHeaderItem()
    .setTitle('Evaluator Information / Maklumat Penilai')
    .setHelpText('Please complete your details before evaluating the system.');

  form.addTextItem().setTitle('Evaluator Name / Nama Penilai').setRequired(true);
  form.addTextItem().setTitle('Position / Jawatan').setRequired(true);

  var unitItem = form.addListItem()
    .setTitle('Unit / Bahagian (Pejabat SUK Johor)')
    .setChoiceValues([
      'Bahagian Khidmat Pengurusan (BKP - Admin)',
      'Unit Kewangan (UKW)',
      'Unit Pentadbiran (UPT)',
      'Unit Pengurusan Bangunan dan Aset (UPBA)',
      'Unit Korporat dan Kualiti (UKK)',
      'Unit Keselamatan dan Bencana Alam (UKBA)',
      'Unit Dasar, Keurussetiaan dan Perolehan - ICT (UDKP)',
      'Unit Istiadat dan Protokol (UIP)',
      'Unit Undang-Undang (UUU)',
      'Unit Integriti (UINT)',
      'Pejabat Setiausaha Kerajaan Johor (PSUK)',
      'Pejabat Timbalan SUK (PTSUK)',
      'Kediaman Rasmi Setiausaha Kerajaan Johor (KRSUK)',
      'Perbadanan Setiausaha Kerajaan Johor (SSI)',
      'Lain-lain / Other'
    ])
    .setRequired(true);

  form.addTextItem()
    .setTitle('Organisation / Organisasi')
    .setHelpText('Contoh: Pejabat Setiausaha Kerajaan Johor (Bahagian Khidmat Pengurusan)')
    .setRequired(true);

  form.addDateItem().setTitle('Evaluation Date / Tarikh Penilaian').setRequired(true);

  var scaleCols = [
    '1 - Strongly Disagree',
    '2 - Disagree',
    '3 - Neutral',
    '4 - Agree',
    '5 - Strongly Agree'
  ];

  // Helper to add a clean Likert Grid Section
  function addGridSection(title, rows) {
    form.addPageBreakItem()
      .setTitle(title)
      .setHelpText('Scale: 1 = Strongly Disagree, 2 = Disagree, 3 = Neutral, 4 = Agree, 5 = Strongly Agree');

    form.addGridItem()
      .setTitle(title)
      .setRows(rows)
      .setColumns(scaleCols)
      .setRequired(true);
  }

  // ==================== PART A ====================
  addGridSection('PART A: USER INTERFACE (UI)', [
    '1. The interface is visually appealing.',
    '2. The colour combination is appropriate.',
    '3. Icons and buttons are easy to recognise.',
    '4. The font style and size are readable.',
    '5. The screen layout is well organised.',
    '6. Navigation between pages is easy.',
    '7. Information is presented clearly.'
  ]);

  // ==================== PART B ====================
  addGridSection('PART B: SYSTEM FUNCTIONALITY', [
    '1. All system functions operate correctly.',
    '2. Buttons and menus work as expected.',
    '3. Input validation works correctly.',
    '4. The system processes user requests accurately.',
    '5. Search functions produce correct results.',
    '6. Reports or outputs are generated correctly.',
    '7. The system successfully performs its intended objectives.'
  ]);

  // ==================== PART C ====================
  addGridSection('PART C: USABILITY', [
    '1. The system is easy to learn.',
    '2. The system is easy to use.',
    '3. Users can complete tasks efficiently.',
    '4. Instructions provided are clear.',
    '5. The workflow is logical.',
    '6. The system reduces manual work.'
  ]);

  // ==================== PART D ====================
  addGridSection('PART D: PERFORMANCE', [
    '1. The system responds quickly.',
    '2. Pages load within an acceptable time.',
    '3. The system performs consistently during use.',
    '4. The system can handle multiple operations without errors.'
  ]);

  // ==================== PART E ====================
  addGridSection('PART E: DATA MANAGEMENT', [
    '1. Data are stored correctly.',
    '2. Retrieved information is accurate.',
    '3. Records can be updated correctly.',
    '4. Records can be deleted correctly.',
    '5. The database maintains data integrity.'
  ]);

  // ==================== PART F ====================
  addGridSection('PART F: SECURITY', [
    '1. Only authorised users can access the system.',
    '2. Login authentication functions correctly.',
    '3. The system prevents unauthorised access.',
    '4. Sensitive information is adequately protected.'
  ]);

  // ==================== PART G ====================
  addGridSection('PART G: RELIABILITY', [
    '1. The system operates without unexpected errors.',
    '2. The system recovers properly after invalid input.',
    '3. The system functions consistently throughout testing.'
  ]);

  // ==================== PART H ====================
  addGridSection('PART H: OVERALL EVALUATION', [
    '1. The system meets its intended objectives.',
    '2. The developed system is useful.',
    '3. The system improves the existing process.',
    '4. I would recommend this system for actual use.',
    '5. Overall, I am satisfied with the developed system.'
  ]);

  // ==================== PART I: OPEN COMMENTS ====================
  form.addPageBreakItem()
    .setTitle('PART I: OPEN COMMENTS')
    .setHelpText('Please share any feedback, observations, or suggestions for system improvement.');

  form.addParagraphTextItem().setTitle('Strengths of the System / Kekuatan Sistem').setRequired(false);
  form.addParagraphTextItem().setTitle('Weaknesses of the System / Kelemahan Sistem').setRequired(false);
  form.addParagraphTextItem().setTitle('Suggestions for Improvement / Cadangan Penambahbaikan').setRequired(false);

  // ==================== PART J: EVALUATOR DECLARATION ====================
  form.addPageBreakItem()
    .setTitle('PART J: EVALUATOR DECLARATION')
    .setHelpText('Please select the overall rating and confirm your evaluation declaration.');

  form.addMultipleChoiceItem()
    .setTitle('Overall Rating / Penilaian Keseluruhan')
    .setChoiceValues(['Excellent', 'Good', 'Satisfactory', 'Needs Improvement'])
    .setRequired(true);

  form.addCheckboxItem()
    .setTitle('Evaluator Declaration & Digital Confirmation / Pengesahan Penilai')
    .setChoiceValues([
      'I confirm that this evaluation is based on my review/testing of the developed system. (Saya mengesahkan penilaian ini adalah berdasarkan semakan/pengujian saya terhadap sistem yang dibangunkan.)'
    ])
    .setRequired(true);

  form.addTextItem()
    .setTitle('Digital Signature (Type Full Name) / Tandatangan Digital (Taip Nama Penuh)')
    .setRequired(true);

  // Link automatically to a Google Sheet for easy Bab 5 UAT charts & calculations
  var ss = SpreadsheetApp.create('Responses - UTHM System Evaluation (SUK Johor)');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  Logger.log('====================================================');
  Logger.log('GOOGLE FORM BERJAYA DIJANA!');
  Logger.log('1. LINK HANTAR KE STAKEHOLDER (Publish URL): ' + form.getPublishedUrl());
  Logger.log('2. LINK EDIT GOOGLE FORM (Edit URL): ' + form.getEditUrl());
  Logger.log('3. LINK GOOGLE SHEET KEPUTUSAN (Sheet URL): ' + ss.getUrl());
  Logger.log('====================================================');
}
