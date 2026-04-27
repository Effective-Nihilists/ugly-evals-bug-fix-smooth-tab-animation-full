// @ts-nocheck
/* eslint-disable */
// TODO: Fix monolith imports — lifted from monolith, needs adaptation to ugly-app
import { setFeedbackContext } from 'client/frontend/FeedbackContext';
import { useEffect, useMemo } from 'react';
import { bahaiTextBotId } from 'shared/Bot';
import { getConversationIdForUsers } from 'shared/Conversation';
import { ConversationTab } from '../pages/ConversationTab';
import { useUser } from '../provider/GlobalContext';

export function BahaiAssistantTab() {
  const user = useUser();

  const conversationId = useMemo(
    () => getConversationIdForUsers(user._id, bahaiTextBotId),
    [user._id],
  );

  useEffect(() => {
    setFeedbackContext('conversationId', conversationId);
    setFeedbackContext('botId', bahaiTextBotId);
    setFeedbackContext('feature', 'bahaiAssistant');
  }, [conversationId]);

  return (
    <ConversationTab
      conversationId={conversationId}
      hideDelete
      hidePin
      hideShare
      hideBackground
      hideSettings
      joinChat
      speakPreferenceKey="bahaiSpeakEnabled"
    />
  );
}
