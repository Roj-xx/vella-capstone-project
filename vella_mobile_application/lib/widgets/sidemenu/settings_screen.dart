import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import '../../core/utils/app_snackbar.dart';
import '../../services/api_client.dart';
import '../../services/rewards_service.dart';
import 'side_menu_item_tile.dart';

/// Settings: notification preferences, leaderboard visibility and account
/// deletion requests. Saved to the backend, so they follow the account.
class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key, this.apiClient});

  final ApiClient? apiClient;

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  static const _red = Color(0xFFB42318);
  static const _redBg = Color(0xFFFFF1F1);

  // (key, title, subtitle, icon) — keys match the backend categories.
  static const _categories = [
    (
      'drives',
      'Donation drives',
      'New drives and changes to drives you joined',
      Icons.event_available_outlined,
    ),
    (
      'requests',
      'Blood requests',
      'Requests that match your blood type. Urgent ones are always sent.',
      Icons.bloodtype_outlined,
    ),
    (
      'rewards',
      'Rewards & recognition',
      'XP, levels, badges and Gallooner milestones',
      Icons.emoji_events_outlined,
    ),
    (
      'learn',
      'Learn updates',
      'New lessons published by the MBD Team',
      Icons.menu_book_outlined,
    ),
    (
      'reminders',
      'Eligibility reminders',
      'When you can donate again',
      Icons.notifications_active_outlined,
    ),
  ];

  late final ApiClient _api = widget.apiClient ?? ApiClient();
  Map<String, bool> _prefs = {};
  bool _leaderboardOptIn = false;
  String? _deletionRequestedAt;
  bool _loading = true;
  String? _error;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  void _apply(Object? response) {
    final data = Map<String, dynamic>.from((response as Map)['data'] as Map);
    _prefs = {
      for (final entry in Map<String, dynamic>.from(
        data['notificationPrefs'] as Map,
      ).entries)
        entry.key: entry.value == true,
    };
    _leaderboardOptIn = data['leaderboardOptIn'] == true;
    _deletionRequestedAt = data['deletionRequestedAt'] as String?;
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final response = await _api.get('/users/me/settings');
      if (!mounted) return;
      setState(() => _apply(response));
    } catch (_) {
      if (mounted) setState(() => _error = "Couldn't load your settings.");
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _showError(Object error) {
    if (!mounted) return;
    showAppSnackBar(context, message: '$error'.replaceFirst('Exception: ', ''));
  }

  Future<void> _setPref(String key, bool value) async {
    final previous = _prefs[key];
    setState(() => _prefs = {..._prefs, key: value});
    try {
      await _api.put('/users/me/settings/notifications', {key: value});
    } catch (error) {
      if (mounted) setState(() => _prefs = {..._prefs, key: previous ?? true});
      _showError(error);
    }
  }

  Future<void> _setLeaderboard(bool value) async {
    setState(() => _leaderboardOptIn = value);
    try {
      await RewardsService(apiClient: _api).setLeaderboardOptIn(value);
    } catch (error) {
      if (mounted) setState(() => _leaderboardOptIn = !value);
      _showError(error);
    }
  }

  Future<void> _toggleDeletion() async {
    final requesting = _deletionRequestedAt == null;
    if (requesting) {
      final confirmed = await showDialog<bool>(
        context: context,
        builder: (context) => AlertDialog(
          title: const Text('Request account deletion?'),
          content: const Text(
            'The MBD Team will close your VELLA account and remove your personal '
            'profile. Your donation records are kept as health records, as '
            'required. You can cancel the request until it is processed.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Keep my account'),
            ),
            TextButton(
              onPressed: () => Navigator.pop(context, true),
              style: TextButton.styleFrom(foregroundColor: _red),
              child: const Text('Request deletion'),
            ),
          ],
        ),
      );
      if (confirmed != true) return;
    }
    setState(() => _saving = true);
    try {
      final response = requesting
          ? await _api.post(
              '/users/me/deletion-request',
              const <String, dynamic>{},
            )
          : await _api.delete('/users/me/deletion-request');
      if (!mounted) return;
      setState(() => _apply(response));
      showAppSnackBar(
        context,
        message: requesting
            ? 'Deletion request sent to the MBD Team.'
            : 'Deletion request cancelled.',
      );
    } catch (error) {
      _showError(error);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Widget _switchTile({
    required IconData icon,
    required String title,
    required String subtitle,
    required bool value,
    required ValueChanged<bool> onChanged,
  }) {
    return MergeSemantics(
      child: SideMenuItemTile(
        icon: icon,
        iconBgColor: _redBg,
        iconColor: _red,
        title: title,
        subtitle: subtitle,
        onTap: () => onChanged(!value),
        trailing: Switch.adaptive(
          value: value,
          activeTrackColor: _red,
          onChanged: onChanged,
        ),
      ),
    );
  }

  String _formatDate(String iso) {
    final date = DateTime.tryParse(iso)?.toLocal();
    return date == null
        ? ''
        : MaterialLocalizations.of(context).formatMediumDate(date);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(
            Icons.arrow_back_ios_new_rounded,
            color: Color(0xFF101828),
            size: 20,
          ),
          onPressed: () => Navigator.pop(context),
        ),
        title: const Text(
          'Settings',
          style: TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: 16,
            fontWeight: FontWeight.w700,
            color: Color(0xFF101828),
          ),
        ),
        centerTitle: true,
      ),
      body: SafeArea(
        child: _loading
            ? const Center(child: CircularProgressIndicator())
            : _error != null
            ? Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(_error!, style: AppTextStyles.muted),
                    TextButton(
                      onPressed: _load,
                      child: const Text('Try again'),
                    ),
                  ],
                ),
              )
            : ListView(
                padding: const EdgeInsets.symmetric(
                  horizontal: 20,
                  vertical: 24,
                ),
                children: [
                  const SideMenuSectionLabel('NOTIFICATIONS'),
                  SideMenuCard([
                    for (final (key, title, subtitle, icon) in _categories)
                      _switchTile(
                        icon: icon,
                        title: title,
                        subtitle: subtitle,
                        value: _prefs[key] ?? true,
                        onChanged: (value) => _setPref(key, value),
                      ),
                  ]),
                  const SizedBox(height: 24),
                  const SideMenuSectionLabel('PRIVACY'),
                  SideMenuCard([
                    _switchTile(
                      icon: Icons.leaderboard_outlined,
                      title: 'Show me on the leaderboard',
                      subtitle:
                          'Only your display name is shown, never your blood type or contact details',
                      value: _leaderboardOptIn,
                      onChanged: _setLeaderboard,
                    ),
                  ]),
                  const SizedBox(height: 24),
                  const SideMenuSectionLabel('ACCOUNT'),
                  SideMenuCard([
                    SideMenuItemTile(
                      icon: _deletionRequestedAt == null
                          ? Icons.person_remove_outlined
                          : Icons.undo_rounded,
                      iconBgColor: _redBg,
                      iconColor: _red,
                      title: _deletionRequestedAt == null
                          ? 'Request account deletion'
                          : 'Cancel deletion request',
                      subtitle: _deletionRequestedAt == null
                          ? 'Ask the MBD Team to close your account'
                          : 'Requested on ${_formatDate(_deletionRequestedAt!)} · waiting for the MBD Team',
                      onTap: _saving ? null : _toggleDeletion,
                    ),
                  ]),
                ],
              ),
      ),
    );
  }
}
