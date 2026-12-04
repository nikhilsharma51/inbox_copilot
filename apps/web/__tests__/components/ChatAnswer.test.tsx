import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ChatAnswer } from '@/components/ChatAnswer';
import type { ChatMessage } from '@/hooks/useChat';

describe('ChatAnswer', () => {
  describe('user messages', () => {
    it('renders user message with correct styling', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'user',
        content: 'Hello, assistant!',
      };

      const { container } = render(<ChatAnswer message={message} />);

      expect(screen.getByText('Hello, assistant!')).toBeInTheDocument();
      expect(container.querySelector('.bg-forest')).toBeInTheDocument();
    });

    it('preserves whitespace in user messages', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'user',
        content: 'Line 1\nLine 2\n  Indented',
      };

      render(<ChatAnswer message={message} />);
      const element = screen.getByText(/Line 1/);
      expect(element).toHaveClass('whitespace-pre-wrap');
    });
  });

  describe('assistant messages', () => {
    it('renders assistant message with markdown', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: '**Bold text** and *italic text*',
      };

      render(<ChatAnswer message={message} />);
      
      expect(screen.getByText('Bold text')).toBeInTheDocument();
      expect(screen.getByText('italic text')).toBeInTheDocument();
    });

    it('renders error messages with error styling', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: 'Something went wrong',
        isError: true,
      };

      const { container } = render(<ChatAnswer message={message} />);
      
      expect(screen.getByText('Something went wrong')).toBeInTheDocument();
      expect(container.querySelector('.text-red-700')).toBeInTheDocument();
    });
  });

  describe('markdown safety', () => {
    it('blocks images and shows alt text', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: 'Here is an image: ![My Image](https://example.com/image.png)',
      };

      render(<ChatAnswer message={message} />);
      
      expect(screen.getByText('My Image')).toBeInTheDocument();
      expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });

    it('blocks images without alt text', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: 'Image: ![](https://example.com/image.png)',
      };

      render(<ChatAnswer message={message} />);
      
      expect(screen.getByText('[image]')).toBeInTheDocument();
      expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });

    it('allows safe HTTP links', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: 'Visit [Example](https://example.com)',
      };

      render(<ChatAnswer message={message} />);
      
      const link = screen.getByRole('link', { name: 'Example' });
      expect(link).toHaveAttribute('href', 'https://example.com');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('allows HTTPS links', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: '[Link](https://secure.example.com)',
      };

      render(<ChatAnswer message={message} />);
      
      const link = screen.getByRole('link', { name: 'Link' });
      expect(link).toHaveAttribute('href', 'https://secure.example.com');
    });

    it('allows mailto links', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: '[Email](mailto:test@example.com)',
      };

      render(<ChatAnswer message={message} />);
      
      const link = screen.getByRole('link', { name: 'Email' });
      expect(link).toHaveAttribute('href', 'mailto:test@example.com');
    });

    it('blocks javascript: links', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: '[Click](javascript:alert("xss"))',
      };

      render(<ChatAnswer message={message} />);
      
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
      expect(screen.getByText('Click')).toBeInTheDocument();
    });

    it('blocks data: links', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: '[Link](data:text/html,<script>alert("xss")</script>)',
      };

      render(<ChatAnswer message={message} />);
      
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('blocks file: links', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: '[File](file:///etc/passwd)',
      };

      render(<ChatAnswer message={message} />);
      
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('blocks relative links', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: '[Relative](../secret/path)',
      };

      render(<ChatAnswer message={message} />);
      
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });
  });

  describe('tool calls', () => {
    it('displays tool calls when present', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: 'Here are your emails',
        toolCalls: ['search_emails', 'get_email'],
      };

      render(<ChatAnswer message={message} />);
      
      expect(screen.getByText('Used: search_emails, get_email')).toBeInTheDocument();
    });

    it('does not display tool calls section when empty', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: 'Response',
        toolCalls: [],
      };

      render(<ChatAnswer message={message} />);
      
      expect(screen.queryByText(/Used:/)).not.toBeInTheDocument();
    });

    it('does not display tool calls section when undefined', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: 'Response',
      };

      render(<ChatAnswer message={message} />);
      
      expect(screen.queryByText(/Used:/)).not.toBeInTheDocument();
    });
  });

  describe('draft card', () => {
    it('displays draft card when draftId is present', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: 'I created a draft for you',
        draftId: 'draft-123',
      };

      render(<ChatAnswer message={message} />);
      
      expect(screen.getByText('Draft created')).toBeInTheDocument();
      expect(screen.getByText('Nothing has been sent.')).toBeInTheDocument();
      
      const link = screen.getByRole('link', { name: /Open draft/i });
      expect(link).toHaveAttribute('href', '/dashboard/draft/draft-123');
    });

    it('does not display draft card when draftId is undefined', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: 'Response',
      };

      render(<ChatAnswer message={message} />);
      
      expect(screen.queryByText('Nothing has been sent.')).not.toBeInTheDocument();
    });

    it('does not display draft card when draftId is explicitly undefined', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: 'Response',
        draftId: undefined,
      };

      render(<ChatAnswer message={message} />);
      
      expect(screen.queryByText('Nothing has been sent.')).not.toBeInTheDocument();
    });
  });

  describe('XSS protection', () => {
    it('does not execute script tags in markdown', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: '<script>alert("xss")</script>',
      };

      const { container } = render(<ChatAnswer message={message} />);
      
      // Script tags should not be rendered as executable scripts
      expect(container.querySelector('script')).not.toBeInTheDocument();
    });

    it('does not render HTML onclick handlers', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: '<div onclick="alert(\'xss\')">Click me</div>',
      };

      const { container } = render(<ChatAnswer message={message} />);
      
      // HTML should not be parsed - react-markdown treats it as text
      const divs = container.querySelectorAll('div[onclick]');
      expect(divs).toHaveLength(0);
    });

    it('does not render iframe elements', () => {
      const message: ChatMessage = {
        id: '1',
        role: 'assistant',
        content: '<iframe src="https://evil.com"></iframe>',
      };

      const { container } = render(<ChatAnswer message={message} />);
      
      expect(container.querySelector('iframe')).not.toBeInTheDocument();
    });
  });
});
