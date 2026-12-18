import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import AIAgentScreen from '../screens/AIAgentScreen';
import { sendMessageToOpenAI } from '../services/openai';
import { storage } from '../utils/storage';

jest.mock('../services/openai');
jest.mock('../utils/storage');
jest.mock('../utils/errorLogger', () => ({
  log: jest.fn(),
  logStorageError: jest.fn(),
  getUserFriendlyMessage: jest.fn(() => 'Error occurred')
}));

describe('AIAgentScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    storage.getItem.mockResolvedValue([]);
    storage.setItem.mockResolvedValue(true);
  });

  it('renders initial greeting message', () => {
    const { getByText } = render(<AIAgentScreen />);
    expect(getByText(/Hey! I'm Anchor, your personal support companion/i)).toBeTruthy();
  });

  it('renders Quick Help buttons', () => {
    const { getByText } = render(<AIAgentScreen />);
    expect(getByText('Help me calm down')).toBeTruthy();
    expect(getByText('Breathing exercises')).toBeTruthy();
  });

  it('renders text input and send button', () => {
    const { getByPlaceholderText, getByLabelText } = render(<AIAgentScreen />);
    expect(getByPlaceholderText(/How are you feeling/i)).toBeTruthy();
    expect(getByLabelText('Send message')).toBeTruthy();
  });

  it('sends message and displays AI response', async () => {
    sendMessageToOpenAI.mockResolvedValue('I understand. Let me help you.');
    
    const { getByPlaceholderText, getByLabelText, getByText } = render(<AIAgentScreen />);
    const input = getByPlaceholderText(/How are you feeling/i);
    const sendButton = getByLabelText('Send message');
    
    fireEvent.changeText(input, 'I feel overwhelmed');
    fireEvent.press(sendButton);
    
    await waitFor(() => {
      expect(getByText('I feel overwhelmed')).toBeTruthy();
      expect(getByText('I understand. Let me help you.')).toBeTruthy();
    });
  });

  it('clears input after sending', async () => {
    sendMessageToOpenAI.mockResolvedValue('Response');
    
    const { getByPlaceholderText, getByLabelText } = render(<AIAgentScreen />);
    const input = getByPlaceholderText(/How are you feeling/i);
    const sendButton = getByLabelText('Send message');
    
    fireEvent.changeText(input, 'Test');
    fireEvent.press(sendButton);
    
    await waitFor(() => {
      expect(input.props.value).toBe('');
    });
  });

  it('shows typing indicator', async () => {
    sendMessageToOpenAI.mockImplementation(() => 
      new Promise(resolve => setTimeout(() => resolve('Response'), 100))
    );
    
    const { getByPlaceholderText, getByLabelText, getByText } = render(<AIAgentScreen />);
    const input = getByPlaceholderText(/How are you feeling/i);
    const sendButton = getByLabelText('Send message');
    
    fireEvent.changeText(input, 'Test');
    fireEvent.press(sendButton);
    
    await waitFor(() => {
      expect(getByText('AI is typing...')).toBeTruthy();
    });
  });

  it('handles API errors gracefully', async () => {
    sendMessageToOpenAI.mockRejectedValue(new Error('API Error'));
    
    const { getByPlaceholderText, getByLabelText, getByText } = render(<AIAgentScreen />);
    const input = getByPlaceholderText(/How are you feeling/i);
    const sendButton = getByLabelText('Send message');
    
    fireEvent.changeText(input, 'Test');
    fireEvent.press(sendButton);
    
    await waitFor(() => {
      expect(getByText('Error occurred')).toBeTruthy();
    });
  });

  it('loads conversation history', async () => {
    const mockHistory = [
      { type: 'user', text: 'Previous message' },
      { type: 'ai', text: 'Previous response' }
    ];
    storage.getItem.mockResolvedValue(mockHistory);
    
    const { getByText } = render(<AIAgentScreen />);
    
    await waitFor(() => {
      expect(getByText('Previous message')).toBeTruthy();
      expect(getByText('Previous response')).toBeTruthy();
    });
  });

  it('tells users it is an AI, not a therapist', () => {
    const { getByText } = render(<AIAgentScreen />);
    expect(getByText(/I'm an AI, not a therapist or a crisis service/i)).toBeTruthy();
  });

  it('Quick Help buttons send the message', async () => {
    sendMessageToOpenAI.mockResolvedValue('Let us slow down together.');
    const { getByLabelText, getByText } = render(<AIAgentScreen />);
    fireEvent.press(getByLabelText('Help me calm down'));
    await waitFor(() => {
      expect(sendMessageToOpenAI).toHaveBeenCalledWith('Help me calm down', expect.any(Array));
      expect(getByText('Let us slow down together.')).toBeTruthy();
    });
  });

  it('shows crisis resources even when the AI cannot respond', async () => {
    // Simulates the daily limit being reached: no crisis info from the AI.
    sendMessageToOpenAI.mockResolvedValue("You've reached today's message limit (10 messages).");
    const { getByPlaceholderText, getByLabelText } = render(<AIAgentScreen />);
    fireEvent.changeText(getByPlaceholderText(/How are you feeling/i), 'I want to kill myself');
    fireEvent.press(getByLabelText('Send message'));
    await waitFor(() => {
      expect(getByLabelText('Call 988 (Suicide & Crisis Lifeline)')).toBeTruthy();
      expect(getByLabelText('Text HOME to 741741')).toBeTruthy();
      expect(getByLabelText('Call 911 (Emergency)')).toBeTruthy();
    });
  });

  it('does not send crisis cards to the AI as context', async () => {
    sendMessageToOpenAI.mockResolvedValue('I hear you.');
    const { getByPlaceholderText, getByLabelText, getByText } = render(<AIAgentScreen />);
    const input = getByPlaceholderText(/How are you feeling/i);
    fireEvent.changeText(input, 'I want to die');
    fireEvent.press(getByLabelText('Send message'));
    await waitFor(() => expect(getByText('I hear you.')).toBeTruthy());

    fireEvent.changeText(input, 'thank you');
    fireEvent.press(getByLabelText('Send message'));
    await waitFor(() => expect(sendMessageToOpenAI).toHaveBeenCalledTimes(2));
    const history = sendMessageToOpenAI.mock.calls[1][1];
    expect(history.some(msg => msg.type === 'crisis')).toBe(false);
  });

  it('does not show crisis resources for everyday messages', async () => {
    sendMessageToOpenAI.mockResolvedValue('Response');
    const { getByPlaceholderText, getByLabelText, queryByLabelText, getByText } = render(<AIAgentScreen />);
    fireEvent.changeText(getByPlaceholderText(/How are you feeling/i), 'I feel anxious tonight');
    fireEvent.press(getByLabelText('Send message'));
    await waitFor(() => expect(getByText('Response')).toBeTruthy());
    expect(queryByLabelText('Call 988 (Suicide & Crisis Lifeline)')).toBeNull();
  });
});
