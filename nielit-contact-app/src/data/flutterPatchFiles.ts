import type { BackendConnectionConfig } from '../types/campus';

export interface FlutterPatchFile {
  path: string;
  title: string;
  summary: string;
  content: string;
}

export function buildFlutterPatchFiles(config: BackendConnectionConfig): FlutterPatchFile[] {
  const supabaseUrl = config.supabaseUrl.trim() || 'https://your-project.supabase.co';
  const supabaseKey = config.supabaseKey.trim() || 'your-supabase-publishable-key';
  const apiBaseUrl = config.apiBaseUrl.trim() || 'https://your-api-domain.com';

  return [
    {
      path: 'lib/main.dart',
      title: 'Instant App Launch (Non-Blocking Startup)',
      summary: 'Calls runApp() immediately so Android splash does not freeze while Supabase initializes.',
      content: `import 'dart:async';

import 'package:flutter/widgets.dart';

import 'app/nielit_connect_app.dart';
import 'core/backend/supabase_service.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  unawaited(SupabaseService.initialize());
  runApp(const NielitConnectApp());
}`,
    },
    {
      path: 'lib/core/backend/backend_config.dart',
      title: 'Backend & API Configuration',
      summary: 'Reads SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, and API_BASE_URL from dart-define.',
      content: `abstract final class BackendConfig {
  static const supabaseUrl = String.fromEnvironment('SUPABASE_URL');
  static const supabasePublishableKey = String.fromEnvironment(
    'SUPABASE_PUBLISHABLE_KEY',
  );
  static const apiBaseUrl = String.fromEnvironment('API_BASE_URL');

  static bool get isConfigured =>
      supabaseUrl.isNotEmpty && supabasePublishableKey.isNotEmpty;

  static bool get isApiConfigured => apiBaseUrl.isNotEmpty;
}`,
    },
    {
      path: 'lib/core/backend/supabase_service.dart',
      title: 'Async Supabase Initialization',
      summary: 'Initializes Supabase safely in background without blocking the first frame.',
      content: `import 'package:supabase_flutter/supabase_flutter.dart';

import 'backend_config.dart';

abstract final class SupabaseService {
  static Future<void>? _initFuture;
  static bool _initialized = false;

  static Future<void> initialize() {
    if (!BackendConfig.isConfigured) return Future<void>.value();
    return _initFuture ??= _init();
  }

  static Future<void> _init() async {
    await Supabase.initialize(
      url: BackendConfig.supabaseUrl,
      publishableKey: BackendConfig.supabasePublishableKey,
      debug: false,
    );
    _initialized = true;
  }

  static Future<void> ensureInitialized() => initialize();

  static bool get isInitialized =>
      BackendConfig.isConfigured && _initialized;

  static SupabaseClient get client => Supabase.instance.client;
}`,
    },
    {
      path: 'lib/features/onboarding/presentation/portal_intro_screen.dart',
      title: 'Smooth Launch Animation (No Cut-Off)',
      summary: '1200ms logo + typewriter + subtitle reveal with hold and AnimatedSwitcher crossfade.',
      content: `import 'dart:async';

import 'package:material_ui/material_ui.dart';

import '../../../core/backend/backend_config.dart';
import '../../../core/backend/supabase_service.dart';
import '../../../core/design_system/widgets/brand_mark.dart';
import '../../navigation/presentation/portal_public_shell.dart';

class PortalIntroScreen extends StatefulWidget {
  const PortalIntroScreen({super.key});

  @override
  State<PortalIntroScreen> createState() => _PortalIntroScreenState();
}

class _PortalIntroScreenState extends State<PortalIntroScreen>
    with SingleTickerProviderStateMixin {
  static const _title = 'NIELIT Contact';
  late final AnimationController _controller;
  bool _showPortal = false;
  bool _precached = false;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    )..addStatusListener(_handleAnimationStatus);
    _controller.forward();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_precached) {
      _precached = true;
      unawaited(
        precacheImage(
          const AssetImage('assets/images/nielit_gorakhpur_campus.jpg'),
          context,
        ),
      );
    }
  }

  Future<void> _handleAnimationStatus(AnimationStatus status) async {
    if (status != AnimationStatus.completed || !mounted) return;
    if (BackendConfig.isConfigured) {
      await SupabaseService.ensureInitialized().timeout(
        const Duration(seconds: 2),
        onTimeout: () {},
      );
    }
    if (!mounted) return;
    setState(() => _showPortal = true);
  }

  @override
  void dispose() {
    _controller
      ..removeStatusListener(_handleAnimationStatus)
      ..dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 380),
      switchInCurve: Curves.easeOutCubic,
      switchOutCurve: Curves.easeInCubic,
      transitionBuilder: (child, animation) => FadeTransition(
        opacity: animation,
        child: ScaleTransition(
          scale: Tween<double>(begin: 0.97, end: 1).animate(animation),
          child: child,
        ),
      ),
      child: _showPortal
          ? const PortalPublicShell(key: ValueKey('portal-shell'))
          : Scaffold(
              key: const ValueKey('intro-splash'),
              body: DecoratedBox(
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [Color(0xFF12344E), Color(0xFF176A75)],
                  ),
                ),
                child: Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      FadeTransition(
                        opacity: CurvedAnimation(
                          parent: _controller,
                          curve: const Interval(0, 0.3, curve: Curves.easeOut),
                        ),
                        child: ScaleTransition(
                          scale: Tween<double>(begin: 0.78, end: 1).animate(
                            CurvedAnimation(
                              parent: _controller,
                              curve: const Interval(
                                0,
                                0.48,
                                curve: Curves.easeOutBack,
                              ),
                            ),
                          ),
                          child: Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: const Color(0x18FFFFFF),
                              border: Border.all(
                                color: const Color(0x33FFFFFF),
                              ),
                            ),
                            child: const BrandMark(size: 96),
                          ),
                        ),
                      ),
                      const SizedBox(height: 22),
                      AnimatedBuilder(
                        animation: _controller,
                        builder: (context, child) {
                          final count =
                              (_controller.value / 0.55 * _title.length)
                                  .floor()
                                  .clamp(0, _title.length);
                          return Text(
                            _title.substring(0, count),
                            key: const ValueKey('intro-title'),
                            textAlign: TextAlign.center,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 28,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.6,
                            ),
                          );
                        },
                      ),
                      const SizedBox(height: 10),
                      FadeTransition(
                        opacity: CurvedAnimation(
                          parent: _controller,
                          curve: const Interval(0.48, 0.75, curve: Curves.easeIn),
                        ),
                        child: SlideTransition(
                          position: Tween<Offset>(
                            begin: const Offset(0, 0.35),
                            end: Offset.zero,
                          ).animate(
                            CurvedAnimation(
                              parent: _controller,
                              curve: const Interval(
                                0.48,
                                0.75,
                                curve: Curves.easeOutCubic,
                              ),
                            ),
                          ),
                          child: const Text(
                            'NIELIT Gorakhpur',
                            style: TextStyle(
                              color: Color(0xFFDDEBEA),
                              fontSize: 14,
                              letterSpacing: 1.2,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
    );
  }
}`,
    },
    {
      path: 'lib/core/backend/supabase_storage_service.dart',
      title: 'Supabase Storage Helper',
      summary: 'Unified upload, signed URL, and delete helper for academic-resources, gallery, and lost-found buckets.',
      content: `import 'dart:typed_data';

import 'package:supabase_flutter/supabase_flutter.dart';

import 'supabase_service.dart';

class SupabaseStorageService {
  SupabaseStorageService({SupabaseClient? client})
    : _client = client ?? SupabaseService.client;

  static const academicResourcesBucket = 'academic-resources';
  static const galleryBucket = 'gallery';
  static const lostFoundBucket = 'lost-found';

  final SupabaseClient _client;

  String buildUserObjectPath(String userId, String fileName) {
    final safeName = fileName
        .replaceAll(RegExp(r'[^A-Za-z0-9._-]'), '_')
        .replaceAll(RegExp(r'_+'), '_');
    return '$userId/\${DateTime.now().microsecondsSinceEpoch}_$safeName';
  }

  Future<String> uploadBytes({
    required String bucket,
    required String path,
    required Uint8List bytes,
    required String contentType,
    bool upsert = false,
  }) async {
    await _client.storage.from(bucket).uploadBinary(
          path,
          bytes,
          fileOptions: FileOptions(contentType: contentType, upsert: upsert),
        );
    return path;
  }

  Future<String> createSignedUrl({
    required String bucket,
    required String path,
    Duration expiresIn = const Duration(minutes: 15),
  }) {
    return _client.storage.from(bucket).createSignedUrl(path, expiresIn.inSeconds);
  }

  Future<void> removeFiles({
    required String bucket,
    required List<String> paths,
  }) async {
    if (paths.isEmpty) return;
    await _client.storage.from(bucket).remove(paths);
  }
}`,
    },
    {
      path: 'lib/features/portal/data/supabase_campus_repository.dart',
      title: 'Supabase Notices, Lost & Found & Helpdesk Repository',
      summary: 'Connects notices, lost_found (with Storage photo upload), and helpdesk_tickets to live Supabase tables.',
      content: `import 'dart:typed_data';

import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/backend/supabase_service.dart';
import '../../../core/backend/supabase_storage_service.dart';

class SupabaseNoticeRecord {
  const SupabaseNoticeRecord({
    required this.id,
    required this.title,
    required this.body,
    required this.scope,
    required this.createdAt,
  });

  factory SupabaseNoticeRecord.fromJson(Map<String, dynamic> json) =>
      SupabaseNoticeRecord(
        id: json['id'] as String,
        title: json['title'] as String,
        body: json['body'] as String,
        scope: (json['scope'] as String? ?? 'both').toUpperCase(),
        createdAt: DateTime.parse(json['created_at'] as String),
      );

  final String id;
  final String title;
  final String body;
  final String scope;
  final DateTime createdAt;
}

class SupabaseLostFoundRecord {
  const SupabaseLostFoundRecord({
    required this.id,
    required this.reportType,
    required this.title,
    required this.location,
    this.photoPath,
  });

  factory SupabaseLostFoundRecord.fromJson(Map<String, dynamic> json) =>
      SupabaseLostFoundRecord(
        id: json['id'] as String,
        reportType: json['report_type'] as String,
        title: json['title'] as String,
        location: (json['location'] as String?) ?? 'Campus',
        photoPath: json['photo_path'] as String?,
      );

  final String id;
  final String reportType;
  final String title;
  final String location;
  final String? photoPath;
}

class SupabaseCampusRepository {
  SupabaseCampusRepository({SupabaseClient? client})
    : _client = client ?? SupabaseService.client,
      _storage = SupabaseStorageService(client: client);

  final SupabaseClient _client;
  final SupabaseStorageService _storage;

  bool get hasSession =>
      SupabaseService.isInitialized && _client.auth.currentUser != null;

  Future<List<SupabaseNoticeRecord>> listPublishedNotices() async {
    final rows = await _client
        .from('notices')
        .select('id, title, body, scope, created_at')
        .eq('status', 'published')
        .order('created_at', ascending: false);
    return rows
        .map((r) => SupabaseNoticeRecord.fromJson(Map<String, dynamic>.from(r)))
        .toList(growable: false);
  }

  Future<void> publishNotice({
    required String title,
    required String body,
    String scope = 'both',
  }) async {
    final user = _client.auth.currentUser;
    if (user == null) throw StateError('Sign in required');
    await _client.from('notices').insert({
      'title': title.trim(),
      'body': body.trim(),
      'scope': scope.toLowerCase(),
      'published_by': user.id,
      'status': 'published',
      'published_at': DateTime.now().toUtc().toIso8601String(),
    });
  }

  Future<List<SupabaseLostFoundRecord>> listLostFound() async {
    final rows = await _client
        .from('lost_found')
        .select('id, report_type, title, location, photo_path')
        .order('created_at', ascending: false);
    return rows
        .map(
          (r) => SupabaseLostFoundRecord.fromJson(Map<String, dynamic>.from(r)),
        )
        .toList(growable: false);
  }

  Future<void> createLostFoundReport({
    required String type,
    required String title,
    required String location,
    Uint8List? imageBytes,
    String? imageFileName,
  }) async {
    final user = _client.auth.currentUser;
    if (user == null) throw StateError('Sign in required');

    String? photoPath;
    if (imageBytes != null && imageFileName != null) {
      final path = _storage.buildUserObjectPath(user.id, imageFileName);
      final ext = imageFileName.toLowerCase().split('.').last;
      final contentType = switch (ext) {
        'png' => 'image/png',
        'webp' => 'image/webp',
        _ => 'image/jpeg',
      };
      photoPath = await _storage.uploadBytes(
        bucket: SupabaseStorageService.lostFoundBucket,
        path: path,
        bytes: imageBytes,
        contentType: contentType,
      );
    }

    await _client.from('lost_found').insert({
      'report_type': type.toLowerCase(),
      'title': title.trim(),
      'location': location.trim(),
      'photo_path': photoPath,
      'reported_by': user.id,
    });
  }

  Future<void> submitHelpdeskTicket({
    required String category,
    required String subject,
    required String message,
  }) async {
    final user = _client.auth.currentUser;
    if (user == null) throw StateError('Sign in required');
    await _client.from('helpdesk_tickets').insert({
      'requester_id': user.id,
      'category': category,
      'subject': subject.trim(),
      'message': message.trim(),
    });
  }
}`,
    },
    {
      path: 'lib/core/network/api_client.dart',
      title: 'REST API Client',
      summary: 'HTTP JSON client with Supabase JWT Bearer authorization and 15s timeout.',
      content: `import 'dart:convert';

import 'package:http/http.dart' as http;

import '../backend/backend_config.dart';
import '../backend/supabase_service.dart';

class ApiException implements Exception {
  const ApiException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  @override
  String toString() => message;
}

class ApiClient {
  ApiClient({http.Client? httpClient, String? baseUrl})
    : _http = httpClient ?? http.Client(),
      _baseUrl = baseUrl ?? BackendConfig.apiBaseUrl;

  final http.Client _http;
  final String _baseUrl;

  bool get isConfigured => _baseUrl.isNotEmpty;

  Map<String, String> _headers() {
    final headers = <String, String>{
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    if (SupabaseService.isInitialized) {
      final token = SupabaseService.client.auth.currentSession?.accessToken;
      if (token != null && token.isNotEmpty) {
        headers['Authorization'] = 'Bearer $token';
      }
    }
    return headers;
  }

  Uri _uri(String path) {
    final cleanBase = _baseUrl.endsWith('/')
        ? _baseUrl.substring(0, _baseUrl.length - 1)
        : _baseUrl;
    final cleanPath = path.startsWith('/') ? path : '/$path';
    return Uri.parse('$cleanBase$cleanPath');
  }

  Future<Map<String, dynamic>> getJson(String path) async {
    if (!isConfigured) throw const ApiException('API_BASE_URL not configured.');
    final response = await _http
        .get(_uri(path), headers: _headers())
        .timeout(const Duration(seconds: 15));
    return _decode(response);
  }

  Future<Map<String, dynamic>> postJson(
    String path,
    Map<String, dynamic> body,
  ) async {
    if (!isConfigured) throw const ApiException('API_BASE_URL not configured.');
    final response = await _http
        .post(_uri(path), headers: _headers(), body: jsonEncode(body))
        .timeout(const Duration(seconds: 15));
    return _decode(response);
  }

  Map<String, dynamic> _decode(http.Response response) {
    final raw = response.body.isEmpty ? '{}' : response.body;
    final decoded = jsonDecode(raw);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final msg = decoded is Map && decoded['error'] != null
          ? decoded['error'].toString()
          : 'Request failed (\${response.statusCode})';
      throw ApiException(msg, statusCode: response.statusCode);
    }
    return decoded is Map<String, dynamic> ? decoded : {'data': decoded};
  }
}`,
    },
    {
      path: 'lib/core/network/campus_api_service.dart',
      title: 'Campus API & Mitra Service',
      summary: 'Connects REST endpoints and Supabase Edge Functions with clean fallback.',
      content: `import '../backend/supabase_service.dart';
import 'api_client.dart';

class CampusApiService {
  CampusApiService({ApiClient? client}) : _client = client ?? ApiClient();

  final ApiClient _client;

  Future<String?> askMitra(String message) async {
    if (_client.isConfigured) {
      final data = await _client.postJson('/mitra/chat', {'message': message});
      return data['reply'] as String?;
    }
    if (SupabaseService.isInitialized) {
      final res = await SupabaseService.client.functions.invoke(
        'mitra-chat',
        body: {'message': message},
      );
      if (res.data is Map && (res.data as Map)['reply'] != null) {
        return (res.data as Map)['reply'].toString();
      }
    }
    return null;
  }

  Future<Map<String, dynamic>> fetchEndpoint(String path) =>
      _client.getJson(path);

  Future<Map<String, dynamic>> postEndpoint(
    String path,
    Map<String, dynamic> payload,
  ) => _client.postJson(path, payload);
}`,
    },
    {
      path: 'supabase.defines.json',
      title: 'Supabase & API Keys Config',
      summary: 'Place in your Flutter project root and pass with --dart-define-from-file=supabase.defines.json.',
      content: `{
  "SUPABASE_URL": "${supabaseUrl}",
  "SUPABASE_PUBLISHABLE_KEY": "${supabaseKey}",
  "API_BASE_URL": "${apiBaseUrl}"
}`,
    },
  ];
}
