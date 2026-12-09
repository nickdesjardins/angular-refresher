import { TestBed } from '@angular/core/testing';
import { FeedbackButtons } from './feedback-buttons';

describe('FeedbackButtons', () => {
  it('emits the chosen feedback through its output', async () => {
    const fixture = TestBed.createComponent(FeedbackButtons);
    await fixture.whenStable();
    const onFeedback = vi.fn();
    fixture.componentInstance.feedback.subscribe(onFeedback);

    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    buttons[1].click();

    expect(onFeedback).toHaveBeenCalledTimes(1);
    expect(onFeedback).toHaveBeenCalledWith('not-helpful');
  });
});
