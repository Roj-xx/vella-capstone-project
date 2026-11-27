import 'package:flutter/material.dart';

import 'gallooner_tokens.dart';

/// Recognition event invitation with Accept / Decline (Web Rewards guide §10.2).
/// [invitation] is the API shape: `{event, rsvpStatus, deadlinePassed}`.
class GalloonerInvitationCard extends StatelessWidget {
  const GalloonerInvitationCard({
    super.key,
    required this.invitation,
    required this.onRespond,
    this.busy = false,
  });

  final Map<String, dynamic> invitation;
  final ValueChanged<String> onRespond;
  final bool busy;

  static String _date(
    BuildContext context,
    Object? value, {
    bool time = false,
  }) {
    final date = value is String ? DateTime.tryParse(value) : null;
    if (date == null) return '';
    final localizations = MaterialLocalizations.of(context);
    final day = localizations.formatMediumDate(date);
    return time
        ? '$day · ${localizations.formatTimeOfDay(TimeOfDay.fromDateTime(date))}'
        : day;
  }

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    final event = Map<String, dynamic>.from(invitation['event'] as Map);
    final status = invitation['rsvpStatus'] as String? ?? 'no_response';
    final closed = invitation['deadlinePassed'] == true;
    final answered = status == 'accepted' || status == 'declined';

    Widget detail(IconData icon, String text) => Padding(
      padding: const EdgeInsets.only(top: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 16, color: palette.inkSecondary),
          const SizedBox(width: 8),
          Expanded(child: Text(text, style: palette.supporting)),
        ],
      ),
    );

    return DecoratedBox(
      decoration: palette.card(
        fill: const Color(0xFFFFFBF2),
        border: palette.goldLine,
      ),
      child: Padding(
        padding: GalloonerTokens.cardPadding,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Icon(Icons.mail_outline_rounded, color: palette.goldDeep),
                const SizedBox(width: 10),
                Expanded(child: Text('You are invited', style: palette.action)),
              ],
            ),
            const SizedBox(height: 10),
            Text('${event['title'] ?? ''}', style: palette.body),
            detail(
              Icons.calendar_today_outlined,
              _date(context, event['startsAt'], time: true),
            ),
            detail(Icons.place_outlined, '${event['venue'] ?? ''}'),
            detail(
              Icons.schedule_rounded,
              'Please reply by ${_date(context, event['rsvpDeadline'])}',
            ),
            const SizedBox(height: 14),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: GalloonerTokens.roseSurface,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Text(
                answered
                    ? status == 'accepted'
                          ? 'You accepted this invitation. See you there!'
                          : 'You declined. Your certificate is still yours.'
                    : closed
                    ? 'The reply period has ended.'
                    : 'Will you attend? You keep your certificate either way.',
                style: palette.supporting,
              ),
            ),
            if (!closed) ...[
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: busy || status == 'declined'
                          ? null
                          : () => onRespond('declined'),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: palette.ink,
                        side: BorderSide(color: palette.line),
                        minimumSize: const Size.fromHeight(44),
                      ),
                      child: const Text('Decline'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: FilledButton(
                      onPressed: busy || status == 'accepted'
                          ? null
                          : () => onRespond('accepted'),
                      style: FilledButton.styleFrom(
                        backgroundColor: palette.brand,
                        minimumSize: const Size.fromHeight(44),
                      ),
                      child: Text(busy ? 'Saving…' : 'Accept'),
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}
