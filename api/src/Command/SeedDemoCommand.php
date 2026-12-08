<?php

namespace App\Command;

use App\Demo\DemoData;
use App\Demo\DemoSeeder;
use App\Diagnostic\ScoreUnavailableException;
use App\Security\PasswordPolicy;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Creates the demo organization "Atelier Démo" (see DemoData), for the
 * presentation and the hand checks on preprod. One password for every
 * demo account: generated and shown once, or typed (hidden, like
 * app:user:create, so it never lands in the shell history).
 *
 * Refused on the production site unless --production is given. Never
 * touches another organization.
 */
#[AsCommand(name: 'app:demo:seed', description: 'Create the demo organization "Atelier Démo" with its data')]
final class SeedDemoCommand extends Command
{
    /** Web address of the production site (APP_WEB_URL). */
    public const PRODUCTION_HOST = 'app.reglo.site';

    public function __construct(
        private readonly DemoSeeder $seeder,
        #[Autowire(env: 'APP_WEB_URL')]
        private readonly string $webUrl,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this
            ->addOption('reset', null, InputOption::VALUE_NONE, 'Delete the demo organization first, with its accounts, data and files')
            ->addOption('ask-password', null, InputOption::VALUE_NONE, 'Type the password of the demo accounts instead of generating one')
            ->addOption('production', null, InputOption::VALUE_NONE, 'Allow it on the production site');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $io = new SymfonyStyle($input, $output);

        if (self::PRODUCTION_HOST === parse_url($this->webUrl, \PHP_URL_HOST) && !$input->getOption('production')) {
            $io->error('This is the production site: the demo organization would show to the REGLO team and in the statistics. Add --production if this is wanted.');

            return Command::FAILURE;
        }

        if (null !== $this->seeder->exists()) {
            if (!$input->getOption('reset')) {
                $io->error(\sprintf('"%s" already exists. Add --reset to delete it and create it again.', DemoData::ORGANIZATION));

                return Command::FAILURE;
            }
            $this->seeder->erase();
            $io->text(\sprintf('"%s" deleted.', DemoData::ORGANIZATION));
        }

        $password = $input->getOption('ask-password')
            ? (string) $io->askHidden(\sprintf('Password of the demo accounts (%d characters minimum)', CreateUserCommand::MIN_PASSWORD_LENGTH))
            : self::generatePassword();
        if (!PasswordPolicy::isAcceptable($password)) {
            $io->error(PasswordPolicy::errorMessage());

            return Command::FAILURE;
        }

        try {
            $accounts = $this->seeder->seed($password);
        } catch (ScoreUnavailableException) {
            $io->error('The data service did not answer: the scores of the diagnostics cannot be computed. Nothing was kept, run the command again once it is up.');
            $this->seeder->erase();

            return Command::FAILURE;
        }

        $io->success(\sprintf('"%s" created.', DemoData::ORGANIZATION));
        $io->table(['E-mail', 'Name', 'Role'], array_map(array_values(...), $accounts));
        if (!$input->getOption('ask-password')) {
            $io->text(['Password of every demo account (shown only now):', '  '.$password]);
        }

        return Command::SUCCESS;
    }

    /** 20 characters, without the ones that look alike (0 O, 1 l I). */
    private static function generatePassword(): string
    {
        $alphabet = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $password = '';
        for ($i = 0; $i < 20; ++$i) {
            $password .= $alphabet[random_int(0, \strlen($alphabet) - 1)];
        }

        return $password;
    }
}
