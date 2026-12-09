/**
 * Code samples shown on the Forms Lab page. "Then" samples are older Angular code (NgModules,
 * `*ngIf`, constructor injection, the `Http` service, RxJS 5 patch operators) and exist ONLY
 * as strings. "Now" samples are trimmed copies of the real code in this folder.
 */

export const templateDrivenThen = `
  // app.module.ts: every component, and the forms module, registered in an NgModule
  @NgModule({
    declarations: [AppComponent, SignupComponent],
    imports: [BrowserModule, FormsModule],
    bootstrap: [AppComponent],
  })
  export class AppModule {}

  // signup.component.ts: the form state lives in directives inside the template
  @Component({
    selector: 'app-signup',
    template: \`
      <form #signupForm="ngForm" (ngSubmit)="register(signupForm)">
        <label for="username">Username</label>
        <input id="username" name="username" [(ngModel)]="user.username"
               #username="ngModel" required minlength="3">
        <div *ngIf="username.invalid && (username.touched || signupForm.submitted)">
          <span *ngIf="username.errors.required">Choose a username.</span>
          <span *ngIf="username.errors.minlength">At least 3 characters.</span>
        </div>
        <button type="submit" [disabled]="signupForm.invalid">Create account</button>
      </form>
    \`,
  })
  export class SignupComponent {
    user = { username: '', email: '' };

    constructor(private accounts: AccountService) {}

    register(form: NgForm) {
      this.accounts.register(form.value); // form.value is typed any
    }
  }
`;

export const signalFormNow = `
  // signal-registration-form.ts: no NgModule; the component imports what its template uses
  @Component({
    selector: 'app-signal-registration-form',
    imports: [FormRoot, FormField, FieldErrors],
    templateUrl: './signal-registration-form.html',
  })
  export class SignalRegistrationForm {
    // The data: a plain object in a plain signal.
    protected readonly model = signal(createEmptyRegistration());

    // The form: a typed FieldTree over that signal, with every rule from the schema.
    protected readonly registration = form(this.model, registrationSchema, {
      name: 'registration',
      submission: {
        action: (registration) => this.register(registration),
        onInvalid: (registration) => this.showProblems(registration),
      },
    });
  }

  <!-- signal-registration-form.html -->
  <form [formRoot]="registration">
    <label for="username">Username</label>
    <!-- [formField] syncs the value and sets name, required, minlength... on the input -->
    <input id="username" [formField]="registration.username"
           [attr.aria-invalid]="ariaInvalid(registration.username)"
           aria-describedby="username-status username-errors" />
    <p role="status" id="username-status">{{ usernameStatus().text }}</p>
    <app-field-errors [field]="registration.username" errorId="username-errors" />

    @if (!registration.teamSize().hidden()) {
      <input type="number" [formField]="registration.teamSize" />
    }
    <button type="submit">Create account</button>
  </form>
`;

export const validatorsThen = `
  // A validator function
  export function usernameFormat(control: AbstractControl): { [key: string]: any } {
    return /^[a-z0-9-]*$/.test(control.value) ? null : { usernameFormat: true };
  }

  // ...wrapped in a directive so a template-driven form can use it as an attribute
  @Directive({
    selector: '[usernameFormat][ngModel]',
    providers: [{ provide: NG_VALIDATORS, useExisting: UsernameFormatDirective, multi: true }],
  })
  export class UsernameFormatDirective implements Validator {
    validate(control: AbstractControl): { [key: string]: any } {
      return usernameFormat(control);
    }
  }

  // An async check with the Http service and RxJS 5 patch operators
  import { Http } from '@angular/http';
  import { Observable } from 'rxjs/Observable';
  import 'rxjs/add/observable/timer';
  import 'rxjs/add/operator/map';
  import 'rxjs/add/operator/switchMap';

  @Injectable()
  export class UsernameValidators {
    constructor(private http: Http) {}

    available = (control: AbstractControl) =>
      Observable.timer(400)
        .switchMap(() => this.http.get('/api/usernames/' + control.value))
        .map(res => res.json())
        .map(result => (result.available ? null : { usernameTaken: true }));
  }

  // A cross-field rule went on the group (note the singular "validator" option)
  this.form = this.fb.group({ password: '', confirm: '' }, { validator: passwordsMatch });

  // ...and every message was written in the template, one *ngIf per error key.
`;

export const validatorsNow = `
  // registration-schema.ts: all rules, with their messages, declared once outside the template
  export const registrationSchema = schema<RegistrationModel>((p) => {
    required(p.username, { message: 'Choose a username.' });
    pattern(p.username, /^[a-z0-9-]+$/, {
      message: 'Username can only use lowercase letters (a–z), digits and dashes.',
    });
    // Async: runs only once the rules above pass; pending() is true meanwhile
    validateHttp(p.username, {
      request: ({ value }) => usernameUrl(value()),
      debounce: USERNAME_CHECK_DEBOUNCE_MS,
      onSuccess: (result: UsernameAvailability) =>
        result.available
          ? undefined
          : { kind: USERNAME_TAKEN, message: \`“\${result.username}” is already taken. Try another username.\` },
      onError: (error) => ({
        kind: USERNAME_CHECK_FAILED,
        message: \`Could not check whether this username is available (\${readApiFailure(error).message})\`,
      }),
    });

    // Cross-field: valueOf() reads another field, so editing either password re-validates
    validate(p.confirmPassword, ({ value, valueOf }) =>
      value() !== '' && value() !== valueOf(p.password)
        ? { kind: 'passwordMismatch', message: 'The two passwords do not match.' }
        : undefined,
    );

    // Conditional logic, re-evaluated whenever the plan or the email changes
    applyWhen(p.age, ({ valueOf }) => valueOf(p.plan) !== 'free', (age) =>
      min(age, 18, { message: 'Paid plans need an account holder aged 18 or over.' }),
    );
    hidden(p.teamSize, { when: ({ valueOf }) => valueOf(p.plan) !== 'team' });
    disabled(p.newsletter, {
      when: ({ stateOf }) => (stateOf(p.email).valid() ? false : 'Enter a valid email address first.'),
    });

    // Arrays: rules for every item
    applyEach(p.skills, (skill) => {
      required(skill, { message: ({ index }) => \`Skill \${index() + 1} is empty. Fill it in or remove it.\` });
    });
  });
`;

export const submitAction = `
  // signal-registration-form.ts
  // The action runs unless the form is invalid (a still-pending check does not block it).
  // Errors it returns are attached to fields.
  private async register(registration: FieldTree<RegistrationModel>): Promise<TreeValidationResult> {
    const request = toRegistrationRequest(registration().value());
    try {
      const created = await firstValueFrom(this.http.post<RegistrationResponse>(REGISTRATIONS_URL, request));
      this.outcome.set({ kind: 'created', id: created.id, username: created.username });
      return undefined;
    } catch (error: unknown) {
      const failure = readApiFailure(error);
      // 409 → { kind: 'server', message, fieldTree: registration.username }
      const usernameError = registrationErrorsFor(error, registration);
      if (usernameError) {
        this.outcome.set({ kind: 'rejected', message: failure.message });
        this.afterRender(() => registration.username().focusBoundControl());
        return usernameError; // shown on the field until the user edits it
      }
      this.outcome.set({ kind: 'failed', message: failure.message });
      return undefined; // an outage is not a validation error
    }
  }

  // onInvalid: submit() has already marked every field as touched
  private showProblems(registration: FieldTree<RegistrationModel>): void {
    const first = registration().errorSummary()[0];
    if (first) {
      this.afterRender(() => first.fieldTree().focusBoundControl());
    }
  }
`;

export const untypedReactiveThen = `
  // signup.component.ts (ReactiveFormsModule imported by the NgModule)
  export class SignupComponent implements OnInit, OnDestroy {
    form: FormGroup;
    preview: string;
    private subscription: Subscription;

    constructor(private fb: FormBuilder, private http: Http) {}

    ngOnInit() {
      this.form = this.fb.group({
        username: ['', [Validators.required, Validators.minLength(3)]],
        email: ['', Validators.required],
        skills: this.fb.array([]),
      });
      // Values are typed any: this typo compiles and quietly yields undefined
      this.subscription = this.form.valueChanges.subscribe(value => {
        this.preview = value.usernmae;
      });
    }

    ngOnDestroy() {
      this.subscription.unsubscribe(); // the habit: forgetting it leaks when the source outlives the component
    }

    get skills(): FormArray {
      return this.form.get('skills') as FormArray;
    }

    addSkill() {
      this.skills.push(this.fb.control(''));
    }

    // After reset(), every control's value is null, whatever its initial value was
    clear() {
      this.form.reset();
    }
  }
`;

export const typedReactiveNow = `
  // reactive-signup-form.ts
  export class ReactiveSignupForm {
    // nonNullable: reset() goes back to the initial values, so values are string, not string | null
    private readonly fb = inject(FormBuilder).nonNullable;

    protected readonly signupForm = this.fb.group({
      username: this.fb.control('', {
        validators: [Validators.required, Validators.minLength(3), usernameFormatValidator],
        asyncValidators: [usernameAvailableValidator()],
      }),
      email: this.fb.control('', [Validators.required, Validators.email]),
      passwords: this.fb.group(
        {
          password: this.fb.control('', [Validators.required, Validators.minLength(8)]),
          confirm: this.fb.control('', Validators.required),
        },
        { validators: passwordsMatchValidator },
      ),
      skills: this.fb.array<FormControl<string>>([]),
    });

    // Typed: signupForm.controls.usernmae is a compile error, getRawValue().skills is string[]
    protected readonly controls = this.signupForm.controls;

    // Observables bridged to signals: no manual unsubscribe, and usable in computed()
    protected readonly status = toSignal(this.signupForm.statusChanges, {
      initialValue: this.signupForm.status,
    });
    protected readonly value = toSignal(
      this.signupForm.valueChanges.pipe(map(() => this.signupForm.getRawValue())),
      { initialValue: this.signupForm.getRawValue() },
    );
    protected readonly valueJson = computed(() => JSON.stringify(maskSecrets(this.value()), null, 2));

    protected addSkill(): void {
      this.controls.skills.push(this.fb.control('', [Validators.required, Validators.maxLength(30)]));
    }
  }
`;

export const reactiveValidators = `
  // reactive-validators.ts: validators are plain functions; here the error value is the message
  export const passwordsMatchValidator: ValidatorFn = (group) => {
    const password: unknown = group.get('password')?.value;
    const confirm: unknown = group.get('confirm')?.value;
    return confirm !== '' && password !== confirm
      ? { passwordsMismatch: 'The two passwords do not match.' }
      : null;
  };

  // Call it in an injection context (a field initializer) so it can inject HttpClient.
  export function usernameAvailableValidator(debounceMs = USERNAME_CHECK_DEBOUNCE_MS): AsyncValidatorFn {
    const http = inject(HttpClient);
    return (control: AbstractControl) => {
      const value: unknown = control.value;
      if (typeof value !== 'string' || value === '') {
        return of(null);
      }
      // Angular unsubscribes from the previous run on each new value, so timer() debounces.
      return timer(debounceMs).pipe(
        switchMap(() => http.get<UsernameAvailability>(usernameUrl(value))),
        map((result): ValidationErrors | null =>
          result.available ? null : { usernameTaken: \`“\${result.username}” is already taken. Try another username.\` },
        ),
        catchError((error: unknown) =>
          of({ usernameCheckFailed: \`Could not check whether this username is available (\${readApiFailure(error).message})\` }),
        ),
      );
    };
  }

  // reactive-signup-form.ts, in the submit handler: a 409 becomes an error on the control.
  // It stays until the control's next validation run, i.e. the user's next edit.
  this.controls.username.setErrors({ server: failure.message });
  this.controls.username.markAsTouched();
`;
