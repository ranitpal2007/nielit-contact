export const FLUTTER_COMPLETE_MAIN_DART = `import 'dart:async';
import 'package:flutter/material.dart';

void main() {
  runApp(const NielitContactApp());
}

class AppColors {
  static const ivory = Color(0xFFF8F7F1);
  static const navy = Color(0xFF12344E);
  static const teal = Color(0xFF176A75);
  static const amber = Color(0xFFE5A044);
  static const sage = Color(0xFF75B39B);
  static const border = Color(0xFFE2E2D9);
  static const ink = Color(0xFF1B2A31);
  static const muted = Color(0xFF68777A);
}

class NielitContactApp extends StatelessWidget {
  const NielitContactApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'NIELIT Contact',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        scaffoldBackgroundColor: AppColors.ivory,
        colorScheme: ColorScheme.fromSeed(
          seedColor: AppColors.navy,
          primary: AppColors.navy,
          secondary: AppColors.teal,
          surface: Colors.white,
        ),
      ),
      home: const PortalBootstrapScreen(),
    );
  }
}

class PortalBootstrapScreen extends StatefulWidget {
  const PortalBootstrapScreen({super.key});

  @override
  State<PortalBootstrapScreen> createState() => _PortalBootstrapScreenState();
}

class _PortalBootstrapScreenState extends State<PortalBootstrapScreen> {
  bool _showMain = false;

  @override
  void initState() {
    super.initState();
    Timer(const Duration(milliseconds: 1400), () {
      if (mounted) {
        setState(() => _showMain = true);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 350),
      child: _showMain
          ? const MainPortalShell(key: ValueKey('main'))
          : const _LaunchSplashView(key: ValueKey('splash')),
    );
  }
}

class _LaunchSplashView extends StatelessWidget {
  const _LaunchSplashView({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [AppColors.navy, AppColors.teal],
          ),
        ),
        child: const Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              NielitGlobeMark(size: 88, lightRing: true),
              SizedBox(height: 20),
              Text(
                'NIELIT Contact',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 28,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 0.5,
                ),
              ),
              SizedBox(height: 8),
              Text(
                'NIELIT Gorakhpur',
                style: TextStyle(
                  color: Color(0xFFDDEBEA),
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  letterSpacing: 1.1,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class NielitGlobeMark extends StatelessWidget {
  const NielitGlobeMark({
    super.key,
    this.size = 36,
    this.lightRing = false,
  });

  final double size;
  final bool lightRing;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: lightRing ? const Color(0x22FFFFFF) : Colors.white,
        border: Border.all(
          color: lightRing ? const Color(0x55FFFFFF) : AppColors.border,
          width: 1.5,
        ),
      ),
      child: Center(
        child: Container(
          width: size * 0.72,
          height: size * 0.72,
          decoration: const BoxDecoration(
            shape: BoxShape.circle,
            gradient: RadialGradient(
              colors: [Color(0xFF44D7FF), Color(0xFF0C4FA3)],
            ),
          ),
          child: Center(
            child: Text(
              'N',
              style: TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.w900,
                fontSize: size * 0.38,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class TopWavePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final p1 = Paint()..color = const Color(0x2612344E);
    final path1 = Path()
      ..lineTo(size.width, 0)
      ..lineTo(size.width, size.height * 0.68)
      ..quadraticBezierTo(
        size.width * 0.72,
        size.height * 1.05,
        size.width * 0.44,
        size.height * 0.65,
      )
      ..quadraticBezierTo(
        size.width * 0.18,
        size.height * 0.35,
        0,
        size.height * 0.72,
      )
      ..close();
    canvas.drawPath(path1, p1);

    final p2 = Paint()..color = const Color(0x20176A75);
    final path2 = Path()
      ..lineTo(size.width, 0)
      ..lineTo(size.width, size.height * 0.48)
      ..quadraticBezierTo(
        size.width * 0.65,
        size.height * 0.88,
        size.width * 0.28,
        size.height * 0.45,
      )
      ..quadraticBezierTo(
        size.width * 0.12,
        size.height * 0.25,
        0,
        size.height * 0.50,
      )
      ..close();
    canvas.drawPath(path2, p2);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class CampusUser {
  const CampusUser({
    required this.name,
    required this.role,
    required this.branch,
    required this.campusId,
    required this.subtitle,
  });

  final String name;
  final String role; // student, teacher, admin
  final String branch;
  final String campusId;
  final String subtitle;
}

class NoticeRecord {
  const NoticeRecord({
    required this.id,
    required this.title,
    required this.description,
    required this.category,
    required this.date,
  });

  final String id;
  final String title;
  final String description;
  final String category;
  final String date;
}

class NoteRecord {
  const NoteRecord({
    required this.id,
    required this.title,
    required this.branch,
    required this.semester,
    required this.subject,
    required this.type,
  });

  final String id;
  final String title;
  final String branch;
  final String semester;
  final String subject;
  final String type;
}

class LibraryBookRecord {
  const LibraryBookRecord({
    required this.id,
    required this.title,
    required this.author,
    required this.branch,
    required this.semester,
    required this.subject,
    required this.shelfCode,
    required this.totalCopies,
    required this.availableCopies,
    required this.topics,
    this.uploadedBy,
  });

  final String id;
  final String title;
  final String author;
  final String branch;
  final String semester;
  final String subject;
  final String shelfCode;
  final int totalCopies;
  final int availableCopies;
  final List<String> topics;
  final String? uploadedBy;
}

class MainPortalShell extends StatefulWidget {
  const MainPortalShell({super.key});

  @override
  State<MainPortalShell> createState() => _MainPortalShellState();
}

class _MainPortalShellState extends State<MainPortalShell> {
  int _tabIndex = 0;
  CampusUser? _user;

  final List<NoticeRecord> _notices = [
    const NoticeRecord(
      id: 'n1',
      title: 'Mid-Semester Examination Schedule',
      description: 'Exam Section · 01:00 PM · Academic Block Hall A',
      category: 'Exam',
      date: 'OCT 21',
    ),
    const NoticeRecord(
      id: 'n2',
      title: 'Library Extended Hours During Exams',
      description: 'Central Library · Open till 08:00 PM on weekdays',
      category: 'General',
      date: 'OCT 20',
    ),
    const NoticeRecord(
      id: 'n3',
      title: 'Project Review & Synopsis Guidelines',
      description: 'CSE & ECE Dept · Submit team synopsis by Friday',
      category: 'Academic',
      date: 'OCT 19',
    ),
  ];

  final List<NoteRecord> _notes = [
    const NoteRecord(
      id: 'r1',
      title: 'Data Structures Unit 1–3 Complete Notes',
      branch: 'CSE',
      semester: 'Semester 3',
      subject: 'Data Structures',
      type: 'Notes',
    ),
    const NoteRecord(
      id: 'r2',
      title: 'DBMS Normalization & SQL Lab Manual',
      branch: 'CSE',
      semester: 'Semester 4',
      subject: 'Database Systems',
      type: 'Modules',
    ),
    const NoteRecord(
      id: 'r3',
      title: 'Digital Electronics Karnaugh Map Guide',
      branch: 'ECE',
      semester: 'Semester 3',
      subject: 'Digital Electronics',
      type: 'Notes',
    ),
  ];

  final List<LibraryBookRecord> _books = [
    const LibraryBookRecord(
      id: 'b1',
      title: 'Introduction to Algorithms',
      author: 'Thomas H. Cormen',
      branch: 'CSE',
      semester: 'Semester 3',
      subject: 'Data Structures & Algorithms',
      shelfCode: 'Rack CS-01 · Row A',
      totalCopies: 8,
      availableCopies: 5,
      topics: ['Complexity & Recurrences', 'Sorting & Trees', 'Dynamic Programming', 'Graph Algorithms'],
    ),
    const LibraryBookRecord(
      id: 'b2',
      title: 'Database System Concepts',
      author: 'Silberschatz & Korth',
      branch: 'CSE',
      semester: 'Semester 4',
      subject: 'DBMS',
      shelfCode: 'Rack CS-04 · Row B',
      totalCopies: 6,
      availableCopies: 4,
      topics: ['Relational Algebra & SQL', 'ER Modeling & BCNF', 'Transactions & B+ Trees'],
    ),
    const LibraryBookRecord(
      id: 'b3',
      title: 'Digital Logic & Computer Design',
      author: 'M. Morris Mano',
      branch: 'ECE',
      semester: 'Semester 3',
      subject: 'Digital Electronics',
      shelfCode: 'Rack EC-02 · Row A',
      totalCopies: 9,
      availableCopies: 6,
      topics: ['Boolean Algebra & K-Maps', 'Multiplexers & Adders', 'Flip-Flops & Counters'],
    ),
    const LibraryBookRecord(
      id: 'b4',
      title: 'Python Problem Solving (O-Level)',
      author: 'Satish Jain & Shashi Singh',
      branch: 'Diploma',
      semester: 'Module M3-R5',
      subject: 'NIELIT Diploma IT',
      shelfCode: 'Rack DP-01 · Row A',
      totalCopies: 12,
      availableCopies: 9,
      topics: ['Flowcharts & Control Flow', 'Lists & Dictionaries', 'Functions & File Handling'],
    ),
    const LibraryBookRecord(
      id: 'b5',
      title: 'Higher Engineering Mathematics',
      author: 'B.S. Grewal',
      branch: 'Reference',
      semester: 'Semesters 1–4',
      subject: 'Engineering Mathematics',
      shelfCode: 'Rack RF-01 · Reading Room',
      totalCopies: 10,
      availableCopies: 7,
      topics: ['Matrices & Eigenvalues', 'Differential Equations', 'Laplace & Z-Transforms'],
    ),
  ];

  final Set<String> _issuedBookIds = <String>{};

  void _addNotice(NoticeRecord item) {
    setState(() => _notices.insert(0, item));
  }

  void _addNote(NoteRecord item) {
    setState(() => _notes.insert(0, item));
  }

  void _addBook(LibraryBookRecord book) {
    setState(() => _books.insert(0, book));
  }

  void _toggleIssueBook(LibraryBookRecord book) {
    setState(() {
      if (_issuedBookIds.contains(book.id)) {
        _issuedBookIds.remove(book.id);
      } else {
        _issuedBookIds.add(book.id);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final pages = [
      _HomeTab(
        user: _user,
        notices: _notices,
        onOpenTab: (i) => setState(() => _tabIndex = i),
        onNoticeAdded: _addNotice,
      ),
      const _CoursesTab(),
      _NoticesTab(
        notices: _notices,
        canPost: _user != null && (_user!.role == 'teacher' || _user!.role == 'admin'),
        onNoticeAdded: _addNotice,
      ),
      _NotesTab(
        notes: _notes,
        onNoteAdded: _addNote,
      ),
      _LibraryTab(
        books: _books,
        issuedIds: _issuedBookIds,
        onToggleIssue: _toggleIssueBook,
        onAddBook: _addBook,
      ),
      _MoreTab(
        user: _user,
        onSignIn: (u) => setState(() {
          _user = u;
          _tabIndex = 0;
        }),
        onSignOut: () => setState(() {
          _user = null;
          _tabIndex = 0;
        }),
      ),
    ];

    return Scaffold(
      body: Stack(
        children: [
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            height: 140,
            child: IgnorePointer(
              child: CustomPaint(painter: TopWavePainter()),
            ),
          ),
          SafeArea(
            child: Column(
              children: [
                Container(
                  height: 58,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  decoration: const BoxDecoration(
                    color: Color(0xCCFFFFFF),
                    border: Border(bottom: BorderSide(color: AppColors.border)),
                  ),
                  child: Row(
                    children: [
                      const NielitGlobeMark(size: 32),
                      const SizedBox(width: 10),
                      const Expanded(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'NIELIT Contact',
                              style: TextStyle(
                                color: AppColors.navy,
                                fontWeight: FontWeight.w800,
                                fontSize: 16,
                              ),
                            ),
                            Text(
                              'NIELIT Gorakhpur Portal',
                              style: TextStyle(color: AppColors.muted, fontSize: 11),
                            ),
                          ],
                        ),
                      ),
                      if (_user != null)
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                          decoration: BoxDecoration(
                            color: const Color(0xFFEAF2F5),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Text(
                            _user!.campusId,
                            style: const TextStyle(
                              color: AppColors.navy,
                              fontWeight: FontWeight.w700,
                              fontSize: 11,
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
                Expanded(child: pages[_tabIndex]),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _tabIndex,
        onTap: (i) => setState(() => _tabIndex = i),
        type: BottomNavigationBarType.fixed,
        backgroundColor: Colors.white,
        selectedItemColor: AppColors.navy,
        unselectedItemColor: AppColors.muted,
        selectedFontSize: 11,
        unselectedFontSize: 11,
        items: const [
          BottomNavigationBarItem(icon: Icon(Icons.home_rounded), label: 'Home'),
          BottomNavigationBarItem(icon: Icon(Icons.menu_book_rounded), label: 'Courses'),
          BottomNavigationBarItem(icon: Icon(Icons.notifications_rounded), label: 'Notices'),
          BottomNavigationBarItem(icon: Icon(Icons.description_rounded), label: 'Notes'),
          BottomNavigationBarItem(icon: Icon(Icons.local_library_rounded), label: 'Library'),
          BottomNavigationBarItem(icon: Icon(Icons.menu_rounded), label: 'More'),
        ],
      ),
    );
  }
}

class _HomeTab extends StatelessWidget {
  const _HomeTab({
    required this.user,
    required this.notices,
    required this.onOpenTab,
    required this.onNoticeAdded,
  });

  final CampusUser? user;
  final List<NoticeRecord> notices;
  final ValueChanged<int> onOpenTab;
  final ValueChanged<NoticeRecord> onNoticeAdded;

  @override
  Widget build(BuildContext context) {
    if (user != null) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            'Hello, \${user!.name.split(' ').first}',
            style: const TextStyle(
              color: AppColors.ink,
              fontSize: 22,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            user!.subtitle,
            style: const TextStyle(color: AppColors.muted, fontSize: 13),
          ),
          const SizedBox(height: 16),
          if (user!.role == 'student') ...[
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: AppColors.border),
              ),
              child: const Row(
                children: [
                  SizedBox(
                    width: 68,
                    height: 68,
                    child: Stack(
                      fit: StackFit.expand,
                      children: [
                        CircularProgressIndicator(
                          value: 0.88,
                          strokeWidth: 7,
                          backgroundColor: Color(0xFFF0EEE5),
                          valueColor: AlwaysStoppedAnimation<Color>(AppColors.sage),
                        ),
                        Center(
                          child: Text(
                            '88%',
                            style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16),
                          ),
                        ),
                      ],
                    ),
                  ),
                  SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Overall Attendance',
                          style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16),
                        ),
                        SizedBox(height: 4),
                        Text(
                          'Good Standing · CGPA 8.5 · 3 Assignments',
                          style: TextStyle(color: AppColors.muted, fontSize: 12),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ] else ...[
            GridView.count(
              crossAxisCount: 2,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisSpacing: 10,
              mainAxisSpacing: 10,
              childAspectRatio: 1.5,
              children: [
                _ActionTile(
                  label: 'Post Notice',
                  bg: const Color(0xFFDDEBF0),
                  icon: Icons.campaign_rounded,
                  onTap: () => onOpenTab(2),
                ),
                _ActionTile(
                  label: 'Upload Notes',
                  bg: const Color(0xFFF9E6D5),
                  icon: Icons.upload_file_rounded,
                  onTap: () => onOpenTab(3),
                ),
                _ActionTile(
                  label: 'Central Library',
                  bg: const Color(0xFFDCEFE7),
                  icon: Icons.local_library_rounded,
                  onTap: () => onOpenTab(4),
                ),
                _ActionTile(
                  label: 'Courses',
                  bg: const Color(0xFFFFEDCF),
                  icon: Icons.menu_book_rounded,
                  onTap: () => onOpenTab(1),
                ),
              ],
            ),
          ],
          const SizedBox(height: 20),
          const Text(
            'Recent Notices',
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 8),
          ...notices.take(3).map(
                (n) => Card(
                  color: Colors.white,
                  elevation: 0,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                    side: const BorderSide(color: AppColors.border),
                  ),
                  child: ListTile(
                    title: Text(n.title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                    subtitle: Text('\${n.category} · \${n.date}', style: const TextStyle(fontSize: 12)),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => onOpenTab(2),
                  ),
                ),
              ),
        ],
      );
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(22),
            gradient: const LinearGradient(
              colors: [AppColors.navy, AppColors.teal],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Welcome to\nNIELIT Gorakhpur',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 22,
                  fontWeight: FontWeight.w800,
                  height: 1.2,
                ),
              ),
              const SizedBox(height: 8),
              const Text(
                'Empowering Skills, Building Futures',
                style: TextStyle(color: Color(0xFFE6F2EF), fontSize: 13),
              ),
              const SizedBox(height: 14),
              ElevatedButton.icon(
                onPressed: () => onOpenTab(1),
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.amber,
                  foregroundColor: AppColors.ink,
                ),
                icon: const Icon(Icons.arrow_forward_rounded, size: 18),
                label: const Text('Explore Courses', style: TextStyle(fontWeight: FontWeight.w700)),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisSpacing: 10,
          mainAxisSpacing: 10,
          childAspectRatio: 2.3,
          children: [
            _QuickChip(icon: Icons.menu_book_rounded, label: 'Courses', onTap: () => onOpenTab(1)),
            _QuickChip(icon: Icons.notifications_rounded, label: 'Notices', onTap: () => onOpenTab(2)),
            _QuickChip(icon: Icons.description_rounded, label: 'Notes', onTap: () => onOpenTab(3)),
            _QuickChip(icon: Icons.local_library_rounded, label: 'Library', onTap: () => onOpenTab(4)),
          ],
        ),
        const SizedBox(height: 18),
        const Text(
          'Academic Programmes',
          style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 10),
        _ProgrammeCard(
          title: 'B.Tech Computer Science & Engineering',
          badge: '4 Years · CSE',
          color: AppColors.navy,
          onTap: () => onOpenTab(1),
        ),
        const SizedBox(height: 10),
        _ProgrammeCard(
          title: 'B.Tech Electronics & Communication',
          badge: '4 Years · ECE',
          color: const Color(0xFFC9823A),
          onTap: () => onOpenTab(1),
        ),
      ],
    );
  }
}

class _ActionTile extends StatelessWidget {
  const _ActionTile({
    required this.label,
    required this.bg,
    required this.icon,
    required this.onTap,
  });

  final String label;
  final Color bg;
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(16)),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Icon(icon, color: AppColors.teal),
            Text(label, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
          ],
        ),
      ),
    );
  }
}

class _QuickChip extends StatelessWidget {
  const _QuickChip({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: AppColors.border),
        ),
        child: Row(
          children: [
            Icon(icon, size: 19, color: AppColors.teal),
            const SizedBox(width: 10),
            Text(label, style: const TextStyle(fontWeight: FontWeight.w700, color: AppColors.navy)),
          ],
        ),
      ),
    );
  }
}

class _ProgrammeCard extends StatelessWidget {
  const _ProgrammeCard({
    required this.title,
    required this.badge,
    required this.color,
    required this.onTap,
  });

  final String title;
  final String badge;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      child: Container(
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(18)),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              badge,
              style: const TextStyle(color: Color(0xFFDDEBEA), fontSize: 12, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 6),
            Text(
              title,
              style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w800),
            ),
          ],
        ),
      ),
    );
  }
}

class _CoursesTab extends StatelessWidget {
  const _CoursesTab();

  @override
  Widget build(BuildContext context) {
    final list = <Map<String, String>>[
      {
        'title': 'B.Tech Computer Science & Engineering',
        'badge': '4 Years · CSE',
        'desc': 'Software Development, Data Science, AI & ML',
      },
      {
        'title': 'B.Tech Electronics & Communication',
        'badge': '4 Years · ECE',
        'desc': 'Communication Systems, VLSI Design, Embedded Systems',
      },
      {
        'title': 'NIELIT O-Level & Diploma Programmes',
        'badge': '1–3 Years · IT/EC',
        'desc': 'Python Programming, IoT Systems, Hardware Labs',
      },
    ];
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text('Courses', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
        const SizedBox(height: 4),
        const Text('Explore NIELIT Gorakhpur academic programmes', style: TextStyle(color: AppColors.muted, fontSize: 13)),
        const SizedBox(height: 14),
        ...list.map(
          (c) => Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: AppColors.border),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(c['badge']!, style: const TextStyle(color: AppColors.teal, fontWeight: FontWeight.w700, fontSize: 12)),
                const SizedBox(height: 4),
                Text(c['title']!, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                const SizedBox(height: 6),
                Text(c['desc']!, style: const TextStyle(color: AppColors.muted, fontSize: 13)),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _NoticesTab extends StatefulWidget {
  const _NoticesTab({
    required this.notices,
    required this.canPost,
    required this.onNoticeAdded,
  });

  final List<NoticeRecord> notices;
  final bool canPost;
  final ValueChanged<NoticeRecord> onNoticeAdded;

  @override
  State<_NoticesTab> createState() => _NoticesTabState();
}

class _NoticesTabState extends State<_NoticesTab> {
  String _filter = 'All';

  void _openPostDialog() {
    final titleCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    String category = 'Academic';
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Post New Notice'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'Title')),
            TextField(controller: descCtrl, decoration: const InputDecoration(labelText: 'Details')),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () {
              if (titleCtrl.text.trim().isNotEmpty) {
                widget.onNoticeAdded(
                  NoticeRecord(
                    id: 'n-\${DateTime.now().millisecondsSinceEpoch}',
                    title: titleCtrl.text.trim(),
                    description: descCtrl.text.trim().isEmpty ? 'Official Notice' : descCtrl.text.trim(),
                    category: category,
                    date: 'TODAY',
                  ),
                );
                Navigator.pop(ctx);
              }
            },
            child: const Text('Publish'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _filter == 'All'
        ? widget.notices
        : widget.notices.where((n) => n.category == _filter).toList();
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text('Notices', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
            if (widget.canPost)
              ElevatedButton.icon(
                onPressed: _openPostDialog,
                icon: const Icon(Icons.add, size: 16),
                label: const Text('Post'),
              ),
          ],
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          children: ['All', 'Academic', 'Exam', 'General']
              .map(
                (cat) => ChoiceChip(
                  label: Text(cat),
                  selected: _filter == cat,
                  onSelected: (_) => setState(() => _filter = cat),
                ),
              )
              .toList(),
        ),
        const SizedBox(height: 12),
        ...filtered.map(
          (n) => Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppColors.border),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('\${n.category} · \${n.date}', style: const TextStyle(color: AppColors.teal, fontSize: 11, fontWeight: FontWeight.w700)),
                const SizedBox(height: 4),
                Text(n.title, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
                const SizedBox(height: 4),
                Text(n.description, style: const TextStyle(color: AppColors.muted, fontSize: 13)),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _NotesTab extends StatefulWidget {
  const _NotesTab({required this.notes, required this.onNoteAdded});

  final List<NoteRecord> notes;
  final ValueChanged<NoteRecord> onNoteAdded;

  @override
  State<_NotesTab> createState() => _NotesTabState();
}

class _NotesTabState extends State<_NotesTab> {
  String _branch = 'ALL';

  void _openUploadDialog() {
    final titleCtrl = TextEditingController();
    final subjCtrl = TextEditingController(text: 'Data Structures');
    String branch = 'CSE';
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Upload PDF Notes'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'Document Title')),
            TextField(controller: subjCtrl, decoration: const InputDecoration(labelText: 'Subject')),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () {
              if (titleCtrl.text.trim().isNotEmpty) {
                widget.onNoteAdded(
                  NoteRecord(
                    id: 'note-\${DateTime.now().millisecondsSinceEpoch}',
                    title: titleCtrl.text.trim(),
                    branch: branch,
                    semester: 'Semester 4',
                    subject: subjCtrl.text.trim(),
                    type: 'Notes',
                  ),
                );
                Navigator.pop(ctx);
              }
            },
            child: const Text('Add Note'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final list = _branch == 'ALL'
        ? widget.notes
        : widget.notes.where((n) => n.branch == _branch).toList();
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text('Notes & Storage', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
            ElevatedButton.icon(
              onPressed: _openUploadDialog,
              icon: const Icon(Icons.upload_rounded, size: 16),
              label: const Text('Upload'),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          children: ['ALL', 'CSE', 'ECE']
              .map(
                (b) => ChoiceChip(
                  label: Text(b),
                  selected: _branch == b,
                  onSelected: (_) => setState(() => _branch = b),
                ),
              )
              .toList(),
        ),
        const SizedBox(height: 12),
        ...list.map(
          (item) => Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppColors.border),
            ),
            child: Row(
              children: [
                const Icon(Icons.picture_as_pdf_rounded, color: AppColors.navy),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(item.title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                      Text('\${item.semester} · \${item.subject} · \${item.branch}', style: const TextStyle(color: AppColors.muted, fontSize: 12)),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _LibraryTab extends StatefulWidget {
  const _LibraryTab({
    required this.books,
    required this.issuedIds,
    required this.onToggleIssue,
    required this.onAddBook,
  });

  final List<LibraryBookRecord> books;
  final Set<String> issuedIds;
  final ValueChanged<LibraryBookRecord> onToggleIssue;
  final ValueChanged<LibraryBookRecord> onAddBook;

  @override
  State<_LibraryTab> createState() => _LibraryTabState();
}

class _LibraryTabState extends State<_LibraryTab> {
  String _search = '';
  String _branch = 'All';

  void _openUploadBookDialog() {
    final titleCtrl = TextEditingController();
    final authorCtrl = TextEditingController();
    final subjCtrl = TextEditingController();
    final contributorCtrl = TextEditingController(text: 'Senior Contributor');
    String branch = 'CSE';
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Upload / Share Book'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'Book Title *')),
              TextField(controller: authorCtrl, decoration: const InputDecoration(labelText: 'Author Name *')),
              TextField(controller: subjCtrl, decoration: const InputDecoration(labelText: 'Subject *')),
              TextField(controller: contributorCtrl, decoration: const InputDecoration(labelText: 'Shared By (Senior/Faculty)')),
              const SizedBox(height: 8),
              DropdownButtonFormField<String>(
                value: branch,
                items: const ['CSE', 'ECE', 'Diploma', 'Reference']
                    .map((b) => DropdownMenuItem(value: b, child: Text(b)))
                    .toList(),
                onChanged: (v) => branch = v ?? 'CSE',
                decoration: const InputDecoration(labelText: 'Branch'),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () {
              if (titleCtrl.text.trim().isNotEmpty && authorCtrl.text.trim().isNotEmpty) {
                widget.onAddBook(
                  LibraryBookRecord(
                    id: 'bk-\${DateTime.now().millisecondsSinceEpoch}',
                    title: titleCtrl.text.trim(),
                    author: authorCtrl.text.trim(),
                    branch: branch,
                    semester: 'All Semesters',
                    subject: subjCtrl.text.trim().isEmpty ? branch : subjCtrl.text.trim(),
                    shelfCode: 'Community Shelf',
                    totalCopies: 1,
                    availableCopies: 1,
                    topics: ['Recommended Reference'],
                    uploadedBy: contributorCtrl.text.trim(),
                  ),
                );
                Navigator.pop(ctx);
              }
            },
            child: const Text('Add Book'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final q = _search.trim().toLowerCase();
    final filtered = widget.books.where((b) {
      if (_branch != 'All' && b.branch != _branch) return false;
      if (q.isEmpty) return true;
      return b.title.toLowerCase().contains(q) ||
          b.author.toLowerCase().contains(q) ||
          b.subject.toLowerCase().contains(q);
    }).toList();

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text('Central Library', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
            ElevatedButton.icon(
              onPressed: _openUploadBookDialog,
              icon: const Icon(Icons.add, size: 16),
              label: const Text('Upload Book'),
            ),
          ],
        ),
        const SizedBox(height: 10),
        TextField(
          onChanged: (v) => setState(() => _search = v),
          decoration: InputDecoration(
            hintText: 'Search book, author, or subject...',
            prefixIcon: const Icon(Icons.search),
            filled: true,
            fillColor: Colors.white,
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: const BorderSide(color: AppColors.border),
            ),
          ),
        ),
        const SizedBox(height: 10),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: ['All', 'CSE', 'ECE', 'Diploma', 'Reference']
                .map(
                  (b) => Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(
                      label: Text(b),
                      selected: _branch == b,
                      onSelected: (_) => setState(() => _branch = b),
                    ),
                  ),
                )
                .toList(),
          ),
        ),
        const SizedBox(height: 12),
        ...filtered.map((book) {
          final isIssued = widget.issuedIds.contains(book.id);
          final avail = (book.availableCopies - (isIssued ? 1 : 0)).clamp(0, book.totalCopies);
          return Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppColors.border),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('\${book.branch} · \${book.semester}', style: const TextStyle(color: AppColors.teal, fontSize: 11, fontWeight: FontWeight.w700)),
                const SizedBox(height: 4),
                Text(book.title, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
                Text(book.author, style: const TextStyle(color: AppColors.muted, fontSize: 12)),
                if (book.uploadedBy != null)
                  Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: Text('Shared by \${book.uploadedBy}', style: const TextStyle(color: AppColors.teal, fontSize: 11, fontWeight: FontWeight.w600)),
                  ),
                const SizedBox(height: 10),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('\${book.shelfCode} · \$avail/\${book.totalCopies}', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                    ElevatedButton(
                      onPressed: () => widget.onToggleIssue(book),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: isIssued ? const Color(0xFFEAF2F5) : AppColors.navy,
                        foregroundColor: isIssued ? AppColors.navy : Colors.white,
                      ),
                      child: Text(isIssued ? 'Issued (Return)' : 'Borrow / Reserve'),
                    ),
                  ],
                ),
              ],
            ),
          );
        }),
      ],
    );
  }
}

class _MoreTab extends StatelessWidget {
  const _MoreTab({
    required this.user,
    required this.onSignIn,
    required this.onSignOut,
  });

  final CampusUser? user;
  final ValueChanged<CampusUser> onSignIn;
  final VoidCallback onSignOut;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: AppColors.border),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(user?.name ?? 'NIELIT Campus Connect', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 17)),
                  Text(user != null ? '\${user!.role.toUpperCase()} · \${user!.campusId}' : 'Guest Preview Mode', style: const TextStyle(color: AppColors.muted, fontSize: 12)),
                ],
              ),
              if (user != null)
                OutlinedButton(onPressed: onSignOut, child: const Text('Logout')),
            ],
          ),
        ),
        const SizedBox(height: 14),
        if (user == null) ...[
          const Text('Quick Portal Sign In (Demo)', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
          const SizedBox(height: 8),
          _SignInOption(
            title: 'Student Sign In (Aman Kumar · C2301)',
            subtitle: 'CSE · Semester 4 · Attendance & Courses',
            onTap: () => onSignIn(const CampusUser(name: 'Aman Kumar', role: 'student', branch: 'CSE', campusId: 'C2301', subtitle: 'CSE · Semester 4')),
          ),
          _SignInOption(
            title: 'Faculty Sign In (Dr. R. K. Verma · F101)',
            subtitle: 'Post Notices, Upload Notes & Library',
            onTap: () => onSignIn(const CampusUser(name: 'Dr. R. K. Verma', role: 'teacher', branch: 'CSE', campusId: 'F101', subtitle: 'Faculty Workspace')),
          ),
          _SignInOption(
            title: 'Admin Sign In (Superadmin · ADMIN01)',
            subtitle: 'Institute Operations',
            onTap: () => onSignIn(const CampusUser(name: 'Superadmin', role: 'admin', branch: 'CSE', campusId: 'ADMIN01', subtitle: 'Institute Operations')),
          ),
        ],
      ],
    );
  }
}

class _SignInOption extends StatelessWidget {
  const _SignInOption({required this.title, required this.subtitle, required this.onTap});

  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      color: Colors.white,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: AppColors.border),
      ),
      child: ListTile(
        leading: const Icon(Icons.login_rounded, color: AppColors.navy),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
        subtitle: Text(subtitle, style: const TextStyle(fontSize: 12)),
        onTap: onTap,
      ),
    );
  }
}
`;
